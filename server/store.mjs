import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
export const env = process.env;
export const mode = env.KIPAY_MODE || 'sandbox';
if (!['production','sandbox'].includes(mode)) throw Error('KIPAY_MODE tidak valid');
export const sandbox = mode === 'sandbox';
export const port = Number(env.PORT || 8765);
export const origin = new URL(env.PUBLIC_URL || 'http://127.0.0.1:'+port).origin;
if (!sandbox && !origin.startsWith('https://')) throw Error('Production memerlukan PUBLIC_URL HTTPS');
mkdirSync('data',{recursive:true});
const db = new DatabaseSync(env.NODE_ENV==='test'?':memory:':'data/'+mode+'.sqlite');
db.exec(`
 PRAGMA journal_mode=WAL;
 PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,password TEXT,balance INTEGER DEFAULT 0 CHECK(balance>=0),tg TEXT UNIQUE,model TEXT);
 CREATE TABLE IF NOT EXISTS credentials(hash TEXT PRIMARY KEY,uid INTEGER,kind TEXT,label TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS verified_emails(uid INTEGER PRIMARY KEY,email TEXT NOT NULL,verified_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS incidents(id INTEGER PRIMARY KEY,title TEXT NOT NULL,description TEXT NOT NULL,startedAt TEXT NOT NULL,resolvedAt TEXT);
 CREATE INDEX IF NOT EXISTS by_user ON credentials(uid,kind);
 CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY,uid INTEGER,price INTEGER,total INTEGER,tokens INTEGER,status TEXT,expires TEXT,created INTEGER);
 CREATE TABLE IF NOT EXISTS usage(id INTEGER PRIMARY KEY,uid INTEGER,channel TEXT,model TEXT,supplier TEXT,input INTEGER,output INTEGER,created INTEGER);
 CREATE TABLE IF NOT EXISTS holds(uid INTEGER PRIMARY KEY,amount INTEGER,created INTEGER);
 CREATE TABLE IF NOT EXISTS updates(id INTEGER PRIMARY KEY);
 CREATE INDEX IF NOT EXISTS usage_by_user ON usage(uid,created);
 CREATE TABLE IF NOT EXISTS supplier_prices(model TEXT PRIMARY KEY,listed INTEGER NOT NULL,ratio REAL,completion REAL,changed INTEGER,previous_ratio REAL,previous_completion REAL);
 CREATE TABLE IF NOT EXISTS performance_hour(hour INTEGER,model TEXT,attempts INTEGER,ok INTEGER,elapsed INTEGER,output INTEGER,PRIMARY KEY(hour,model));
`);
export const run=(s,...p)=>db.prepare(s).run(...p);
export const one=(s,...p)=>db.prepare(s).get(...p);
export const all=(s,...p)=>db.prepare(s).all(...p);
export function atomic(fn){
 db.exec('BEGIN IMMEDIATE');
 try { const value=fn(); db.exec('COMMIT'); return value }
 catch(e){db.exec('ROLLBACK');throw e}
}
export function check(ok,message='Permintaan tidak valid.',status=400){
 if(!ok) throw Object.assign(new Error(message),{status});
}
export const random=()=>randomBytes(24).toString('hex');
export const hash=s=>createHash('sha256').update(s).digest('hex');
export function equal(a,b){
 const x=Buffer.from(a||''), y=Buffer.from(b||'');
 return x.length===y.length && timingSafeEqual(x,y);
}
export function issue(uid,kind,ttl,label=''){
 const token=(kind==='api'?'ar_':'')+random();
 run('INSERT INTO credentials VALUES(?,?,?,?,?)',hash(token),uid,kind,label||token.slice(0,10),Date.now()+ttl);
 return token;
}
export function auth(token,kind){
 return one('SELECT u.* FROM users u JOIN credentials c ON c.uid=u.id WHERE hash=? AND kind=? AND expires>?',hash(token),kind,Date.now());
}
export function spendable(uid){
 return one('SELECT balance-coalesce(amount,0) AS value FROM users LEFT JOIN holds ON users.id=holds.uid WHERE users.id=?',uid).value;
}
export function releaseStale(){
 run('DELETE FROM holds WHERE created<?',Date.now()-180000);
 run('DELETE FROM credentials WHERE expires<=?',Date.now());
}
releaseStale();
setInterval(releaseStale,60000).unref();
