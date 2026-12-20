import {request} from './common';

export interface Reading{
 tps:number|null;
 latency:number|null;
 success:number|null;
 history:[number,number][];
}
interface Feed{models:Record<string,Reading>;end:number|null;stale:boolean}
const empty:Reading={tps:null,latency:null,success:null,history:[]};
const time=new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
export function wib(ts:number){return time.format(ts)+' WIB'}
export function snapshot(feed?:Feed){
 const source=!feed?'Memuat nbgate…':!feed.end?'nbgate · Data tidak tersedia':
  'nbgate · '+(feed.stale?'Data lama · ':'')+wib(feed.end);
 return {source,end:feed?.end,stale:feed?.stale,read:(id:string)=>feed?.models[id]??empty};
}
export function followMetrics(root:HTMLElement,render:(data:ReturnType<typeof snapshot>)=>void){
 let timer=0,busy=false;
 const alive=()=>root.isConnected;
 const dispose=()=>{
  clearTimeout(timer);
  document.removeEventListener('visibilitychange',refresh);
  window.removeEventListener('hashchange',check);
 };
 const check=()=>{if(!alive())dispose()};
 async function refresh(){
  if(!alive())return dispose();
  if(busy||document.hidden)return;
  clearTimeout(timer);
  busy=true;
  const feed=await request<Feed>('nbgate-metrics').catch(()=>({models:{},stale:true,end:null}));
  busy=false;
  if(!alive())return dispose();
  render(snapshot(feed));
  timer=window.setTimeout(refresh,30000);
 }
 document.addEventListener('visibilitychange',refresh);
 window.addEventListener('hashchange',check);
 void refresh();
}
