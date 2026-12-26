// The private library: who is asking, and only their own files.
// Storage and Google's keys are passed in, so the tests can run without either service.
import {createHash,randomBytes} from 'node:crypto';
import {SignJWT,jwtVerify} from 'jose';

const DAYS=60, MAX=4_000_000, SESSION='__Host-ms', NONCE='__Host-ms-n', EXT={mid:'MThd',mxl:'PK',xmlz:'\x1f\x8b'};
const KEY=/^[a-f0-9]{24}\/[A-Za-z0-9_-]{1,800}\.(mid|mxl|xmlz)$/;
const json=(data,status=200,cookies=[])=>{const h=new Headers({'content-type':'application/json; charset=utf-8','cache-control':'private, no-store'}); for(const c of cookies)h.append('set-cookie',c); return new Response(JSON.stringify(data),{status,headers:h})};
const cookie=(name,value,age)=>`${name}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
const cookies=q=>Object.fromEntries((q.headers.get('cookie')||'').split(/;\s*/).map(c=>[c.slice(0,c.indexOf('=')),c.slice(c.indexOf('=')+1)]));
const cut=(s,max)=>{s=String(s??'').replace(/[\u0000-\u001f\u007f]+/g,' ').trim(); while(Buffer.byteLength(s)>max)s=[...s].slice(0,-1).join(''); return s};
const folder=sub=>'pustaka/'+createHash('sha256').update('google:'+sub).digest('hex').slice(0,40)+'/';

export function createApi({store,googleKeys,env}){
  const allowed=email=>String(env.LIBRARY_EMAILS||'').toLowerCase().split(/[\s,]+/).filter(Boolean).includes(String(email||'').toLowerCase());
  const on=()=>!!(env.GOOGLE_CLIENT_ID&&env.LIBRARY_EMAILS&&(env.SESSION_SECRET||'').length>=32);
  const secret=()=>new TextEncoder().encode(env.SESSION_SECRET);
  // the allow list is checked on every request, so taking an address off it takes effect at once
  async function who(q){ const t=cookies(q)[SESSION]; if(!t||!on())return null; try{const {payload:p}=await jwtVerify(t,secret(),{algorithms:['HS256'],audience:'music-studio'}); return allowed(p.email)?p:null}catch{return null} }
  // a change must come from our own page
  const own=q=>{const o=q.headers.get('origin'); return !!o&&o===new URL(q.url).origin};

  async function session(q){
    if(q.method==='GET'){ if(!on())return json({on:false}); const me=await who(q); if(me)return json({on:true,email:me.email}); const had=cookies(q)[NONCE], nonce=/^[a-f0-9]{32}$/.test(had||'')?had:randomBytes(16).toString('hex'); return json({on:true,email:null,client:env.GOOGLE_CLIENT_ID,nonce},200,[cookie(NONCE,nonce,3600)]) }
    if(!own(q))return json({error:'asal'},403); if(!on())return json({error:'mati'},503);
    if(q.method==='DELETE')return json({ok:true},200,[cookie(SESSION,'',0)]);
    if(q.method!=='POST')return json({error:'metode'},405);
    let p; try{ const {credential}=await q.json(); p=(await jwtVerify(String(credential),googleKeys,{algorithms:['RS256'],issuer:['https://accounts.google.com','accounts.google.com'],audience:env.GOOGLE_CLIENT_ID})).payload }catch{return json({error:'masuk'},401)}
    const n=cookies(q)[NONCE]; if(!n||p.nonce!==n||!p.sub||p.email_verified!==true)return json({error:'masuk'},401);
    if(!allowed(p.email))return json({error:'akses',email:p.email},403);
    const t=await new SignJWT({email:p.email}).setProtectedHeader({alg:'HS256'}).setSubject(p.sub).setAudience('music-studio').setIssuedAt().setExpirationTime(DAYS+'d').sign(secret());
    return json({email:p.email},200,[cookie(SESSION,t,DAYS*86400),cookie(NONCE,'',0)]) }

  async function library(q){
    const me=await who(q); if(!me)return json({error:'masuk'},401); const mine=folder(me.sub), key=new URL(q.url).searchParams.get('key');
    if(key!==null&&!KEY.test(key))return json({error:'kunci'},400);
    if(q.method==='GET'&&key){ const f=await store.get(mine+key); return f?new Response(f,{headers:{'content-type':'application/octet-stream','x-content-type-options':'nosniff','content-disposition':'attachment','cache-control':'private, max-age=86400'}}):json({error:'hilang'},404) }
    if(q.method==='GET'){ const songs=(await store.list(mine)).flatMap(b=>{const k=b.pathname.slice(mine.length); if(!KEY.test(k))return []; try{const m=JSON.parse(Buffer.from(k.slice(25,k.lastIndexOf('.')),'base64url')); return [{key:k,title:String(m.t||''),by:String(m.b||''),alat:m.a==='biola'?'biola':'piano',at:+new Date(b.uploadedAt)}]}catch{return []}}); return json({songs}) }
    if(!own(q))return json({error:'asal'},403);
    if(q.method==='DELETE'&&key){ await store.del(mine+key); return json({ok:true}) }
    if(q.method!=='POST')return json({error:'metode'},405);
    if(+q.headers.get('content-length')>MAX)return json({error:'besar'},413);
    let m; try{m=JSON.parse(Buffer.from(q.headers.get('x-lagu')||'','base64url'))}catch{} const ext=m?.x, body=Buffer.from(await q.arrayBuffer());
    if(body.length>MAX)return json({error:'besar'},413); if(!Object.hasOwn(EXT,ext||'')||!body.subarray(0,4).toString('latin1').startsWith(EXT[ext]))return json({error:'format'},415);
    const title=cut(m.t,240)||'Tanpa judul', by=cut(m.b,140), biola=m.a==='biola', k=createHash('sha256').update(body).update(biola?'|biola':'').digest('hex').slice(0,24)+'/'+Buffer.from(JSON.stringify(biola?{t:title,b:by,a:'biola'}:{t:title,b:by})).toString('base64url')+'.'+ext; // piano and violin each have their own shelf; a song saved before there was a violin belongs to the piano
    await store.put(mine+k,body);
    // same content under a new title replaces the old entry
    for(const b of await store.list(mine+k.slice(0,25)))if(b.pathname!==mine+k)await store.del(b.pathname);
    return json({song:{key:k,title,by,alat:biola?'biola':'piano',at:Date.now()}},201) }

  const safe=f=>async q=>{try{return await f(q)}catch(e){console.error(e?.name,e?.message);return json({error:'server'},500)}};
  return {session:safe(session),library:safe(library)} }
