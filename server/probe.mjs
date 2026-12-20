import {readFileSync} from 'node:fs';
import {supplierChat} from './ai.mjs';
import {catalog} from '../src/data/catalog.ts';
const [name,model]=process.argv.slice(2);
const routes=JSON.parse(readFileSync('suppliers.json','utf8').replace(/^\uFEFF/,''));
const route=routes.find(r=>r.name===name);
if(!catalog.includes(model)||!route?.models[model]||!process.env[route.keyEnv]||new URL(route.base).hostname.endsWith('.invalid')){
 console.error('Periksa nama supplier, URL, model dan API key. Tidak ada pesan yang dikirim.');
 process.exitCode=1;
}else{
 try{
  const {result}=await supplierChat([route],model,[{role:'user',content:'Reply with just OK.'}],64);
  const {prompt_tokens:i,completion_tokens:o}=result?.usage||{};
  if(!result?.choices?.[0]?.message?.content?.trim()||![i,o].every(n=>Number.isSafeInteger(n)&&n>=0)||i+o===0)throw Error();
  console.log(name,model,'berhasil · input',i,'output',o);
 }catch{console.error('Tes gagal. Cek endpoint, izin model dan respons usage.');process.exitCode=1}
}
