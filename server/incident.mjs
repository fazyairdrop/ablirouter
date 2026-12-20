import {all,run,mode} from './store.mjs';

const [command='list',first='',second='']=process.argv.slice(2);
const now=new Date().toISOString();
function valid(text,max){
 return Boolean(text.trim()) && text.length<=max && !/[\r\n]/.test(text);
}
console.log('Riwayat status Abliroute · '+mode);
if(command==='open'&&valid(first,100)&&valid(second,600)){
 const result=run('INSERT INTO incidents(title,description,startedAt) VALUES(?,?,?)',first.trim(),second.trim(),now);
 console.log('Gangguan dicatat dengan ID '+result.lastInsertRowid);
}else if(command==='resolve'&&/^\d+$/.test(first)){
 const result=run('UPDATE incidents SET resolvedAt=? WHERE id=? AND resolvedAt IS NULL',now,Number(first));
 if(!result.changes)throw Error('Periksa ID. Insiden tidak ditemukan atau sudah selesai.');
 console.log('Gangguan '+first+' selesai.');
}else if(command!=='list'){
 console.error('Gunakan list, open "judul" "keterangan publik", atau resolve ID.');
 process.exitCode=1;
}
console.table(all('SELECT id,title,startedAt,resolvedAt FROM incidents ORDER BY id DESC LIMIT 40'));
