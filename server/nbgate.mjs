import {catalog} from '../src/data/catalog.ts';
import {run,one,all,atomic} from './store.mjs';

const endpoint='https://nbgate.com/api/perf-metrics/summary';
const valid=n=>Number.isFinite(n)&&n>=0;
const percent=n=>valid(n)&&n<=100;
export function normalize(payload,now){
 const data=payload?.data;
 const end=data?.window_end*1000;
 if(payload?.success!==true||!Array.isArray(data.models)||!Number.isSafeInteger(end)||end<=0||end>now+120000)
  throw Error('Invalid nbgate window');
 const models={};
 for(const row of data.models){
  if(!catalog.includes(row?.model_name))continue;
  const {avg_tps,avg_latency_ms,success_rate}=row;
  if(!percent(success_rate)&&!valid(avg_tps)&&!valid(avg_latency_ms))continue;
  models[row.model_name]={
   tps:valid(avg_tps)?avg_tps:null,
   latency:valid(avg_latency_ms)?avg_latency_ms/1000:null,
   success:percent(success_rate)?success_rate:null,
   history:Array.isArray(row.recent_success_series)?row.recent_success_series
    .filter(x=>Number.isSafeInteger(x?.ts)&&x.ts>0&&x.ts<=data.window_end&&percent(x.success_rate))
    .slice(-24).map(x=>[x.ts*1000,x.success_rate]):[]
  };
 }
 if(!Object.keys(models).length)throw Error('No matching models');
 return {end,models};
}

// Only a public summary is requested. Never forward cookies or supplier credentials.
async function download(){
 const res=await fetch(endpoint,{redirect:'error',signal:AbortSignal.timeout(6500),headers:{accept:'application/json'}});
 if(!res.ok)throw Error('nbgate unavailable');
 return res.json();
}
export function createFeed(load=download,clock=Date.now){
 let last=null,inFlight,next=0,failed=false;
 return async ()=>{
  if(!inFlight&&clock()>=next){
   inFlight=Promise.resolve().then(load).then(payload=>{
    const update=normalize(payload,clock());
    if(last&&update.end<last.end)throw Error('Older result');
    last=update;
    failed=false;
   }).catch(()=>{failed=true}).finally(()=>{
    next=clock()+25000;
    inFlight=null;
   });
  }
  await inFlight;
  if(!last||clock()-last.end>3600000)return {end:null,models:{},stale:true};
  return {...last,stale:failed||clock()-last.end>120000};
 };
}
export const supplierMetrics=createFeed();

// Supplier pricing is tracked, never applied: Abliroute sells flat token packs (src/data/pricing.ts),
// so a changed NBgate ratio is surfaced to the admin instead of silently repricing anything.
const pricingEndpoint='https://nbgate.com/api/pricing';
const ratio=n=>Number.isFinite(n)&&n>0&&n<1000;
export function normalizePricing(payload){
 const group=payload?.group_ratio?.default;
 if(payload?.success!==true||!Array.isArray(payload.data)||!ratio(group))throw Error('Invalid nbgate pricing');
 const rows=new Map(payload.data.filter(r=>typeof r?.model_name==='string').map(r=>[r.model_name,r]));
 const models={};
 for(const id of catalog){
  const r=rows.get(id);
  // quota_type 0 is per-token pricing; anything else cannot be compared with token packs.
  const token=r?.quota_type===0&&ratio(r.model_ratio)&&ratio(r.completion_ratio);
  models[id]={listed:Boolean(r),ratio:token?r.model_ratio:null,completion:token?r.completion_ratio:null};
 }
 if(!Object.values(models).some(m=>m.listed))throw Error('No matching models');
 return {group,version:typeof payload.pricing_version==='string'?payload.pricing_version.slice(0,64):null,models};
}
export function recordPricing(models,now){
 atomic(()=>{
  for(const [model,m] of Object.entries(models)){
   const old=one('SELECT listed,ratio,completion FROM supplier_prices WHERE model=?',model);
   if(old&&Boolean(old.listed)===m.listed&&old.ratio===m.ratio&&old.completion===m.completion)continue;
   run(`INSERT INTO supplier_prices VALUES(?,?,?,?,?,?,?) ON CONFLICT(model) DO UPDATE SET listed=excluded.listed,ratio=excluded.ratio,
    completion=excluded.completion,changed=excluded.changed,previous_ratio=excluded.previous_ratio,previous_completion=excluded.previous_completion`,
    model,Number(m.listed),m.ratio,m.completion,old?now:null,old?.ratio??null,old?.completion??null);
  }
 });
}
async function downloadPricing(){
 const res=await fetch(pricingEndpoint,{redirect:'error',signal:AbortSignal.timeout(10000),headers:{accept:'application/json'}});
 if(!res.ok)throw Error('nbgate pricing unavailable');
 return res.json();
}
export const pricingInterval=600000;
export function createPricingSync(load=downloadPricing,clock=Date.now){
 let checked=null,failed=false,group=null,version=null;
 return {
  async sync(){
   try{
    const update=normalizePricing(await load());
    recordPricing(update.models,clock());
    ({group,version}=update);checked=clock();failed=false;
   }catch{failed=true}
  },
  report(){
   return {checked,group,version,stale:failed||!checked||clock()-checked>2*pricingInterval,
    models:all(`SELECT model,listed,ratio,completion,changed,previous_ratio AS previousRatio,previous_completion AS previousCompletion
     FROM supplier_prices ORDER BY model`).filter(r=>catalog.includes(r.model)).map(r=>({...r,listed:Boolean(r.listed)}))};
  }
 };
}
export const supplierPricing=createPricingSync();
