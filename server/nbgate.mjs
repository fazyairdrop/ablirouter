import {catalog} from '../src/data/catalog.ts';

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
