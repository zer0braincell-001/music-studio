import {Engine,LOOKS,tint} from './engine.js';
import {NAMES} from './motion.js'; import {napas} from './napas.js';
import {readMidi,readXml,unzipXml,unzipMscx,unzipAll,express,ring,playable,players,roll,finish,who} from './score.js';
import {writeScore,writeMidi} from './skor.js';
import {asset,assetText,assetModule} from './aset.js';
import {decode,listen,stop as unload,tidy} from './dengar.js';
import {Live} from './live.js';
import {Piano} from './audio.js';
import {Library} from './pustaka.js';
import {solo,slurs} from './biola/rencana.js';
import {tingkat} from './biola/tingkat.js';
import {Rak,Simpanan,utuh} from './rak.js';
import {Tuts} from './tuts.js';
import {Violin} from './biola/suara.js';
import {urai} from './biola/lagu.js';
const $=i=>document.getElementById(i), LEAD=1.6, clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const pic=f=>globalThis.__ASET?'data:image/jpeg;base64,'+document.getElementById('aset:'+f).textContent.trim():f, look=k=>pic((bio()?'biola/':'')+'look/'+k+'.jpg');
const LOOK=[['human_cine','Manusia, sinematik'],['bone_cine','Tengkorak, sinematik'],['human_water','Manusia, cat air'],['bone_water','Tengkorak, cat air']];
const mem={get(k,d){try{return JSON.parse(localStorage.getItem('nj-'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('nj-'+k,JSON.stringify(v))}catch{}}};
const P=Object.assign({look:'human_cine',fmt:'land',lab:'name',expr:true,napas:true,pedal:true,song:'elise',src:'asli',lsnd:false,vol:1,q:'tajam',tab:'gaya',alat:'piano',sudut:'samping',kamera:'atas',lagu:'canon',mode:'auto'},mem.get('prefs',{})); if(!LOOKS[P.look])P.look='human_cine';
const piano=new Piano(); let E,songs=[],cur=null,notes=[],pos=0,playing=false,ctx,chain,c0=0,p0=0,idx=0,live=[],dirty=true,busy=false,picked=null,blob=null,tempo=1,view='anim',live_=null,orig=null,sheetFor=null,SH=null;
// ---- which instrument ---- The piano is always there; the violin has its own stage and is fetched the first time it is asked for.
const violin=new Violin(), SUDUT=[['atas','Atas'],['mata','Mata pemain'],['samping','Samping']], EG={}; let hand_=null;
function bio(){return P.alat==='biola'} const inst=()=>bio()?violin:piano, layar=()=>$(bio()?'cb':'c');
const tuts=new Tuts($('tuts'),async(m,v)=>{ await audioOn(); return piano.press(ctx,chain,m,v) });
// ---- light or dark ---- The page belongs to the picture: watercolour opens the sketchbook, the cinematic look opens the instrument itself. The player can lock either.
const alami=()=>/water/.test(P.look)?'terang':'gelap', mode=()=>P.mode==='terang'||P.mode==='gelap'?P.mode:alami();
function tema(){ const d=document.documentElement.dataset,m=mode(); d.mode=m; tuts.gambar(m); d.gaya=/water/.test(P.look)?'air':'sine'; d.sudut=bio()?P.sudut:P.kamera; press('tema','v',P.mode); document.querySelectorAll('button.mode').forEach(b=>{b.setAttribute('aria-label',m==='gelap'?'Ganti ke tampilan terang':'Ganti ke tampilan gelap');b.title=b.getAttribute('aria-label')}); if(E&&cur)drawRoll() }
document.querySelectorAll('button.mode').forEach(b=>b.onclick=()=>{const m=mode()==='gelap'?'terang':'gelap'; P.mode=m===alami()?'auto':m; save(); tema()});
$('tema').onclick=e=>{const v=e.target.dataset.v; if(v){P.mode=v;save();tema()}};
const own=()=>cur?.audio&&P.src==='asli'&&!bio();
const mmss=t=>{t=Math.max(0,Math.round(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}, secs=s=>{const m=/^(?:(\d+)[:.])?(\d+)$/.exec(String(s).trim());return m?(+m[1]||0)*60+ +m[2]:NaN};
const save=()=>mem.set('prefs',P); 
// messages go where the person is looking: on the start screen, or over the work
let tid=0; const toast=(m,keep)=>{clearTimeout(tid);$('tt').textContent=m;$('toast').hidden=!m;if(m&&!keep)tid=setTimeout(()=>$('toast').hidden=true,7000)};
const fail=m=>{const h=!$('home').hidden; $('err').textContent=h?m:'';$('err').hidden=!m||!h; if(!h&&m)toast(m,true)};
const QL={cepat:[720,30,'720p'],tajam:[1080,30,'1080p'],halus:[1080,60,'1080p, 60 gambar per detik']}; if(!QL[P.q])P.q='tajam';
let sabar=0; const tunggu=async p=>{const d=document.documentElement; sabar++; const t=setTimeout(()=>{d.dataset.tunggu=1},120); try{return await p}finally{clearTimeout(t); if(!--sabar)delete d.dataset.tunggu}}; // a line runs along the top while something is being fetched
let ready; const booted=new Promise(r=>ready=r);
const land=()=>P.fmt==='land'||!!live_; const size=h=>land()?[Math.round(h*16/9/2)*2,h]:[h,Math.round(h*16/9/2)*2];
let Q=720;

// ---- song ----
const main=c=>c.nafas?.maju??(t=>t), asli=c=>c.nafas?.balik??(t=>t); // seconds of the score -> as played, and back
function build(){ // raw score -> what is played, at the chosen tempo
  if(bio()){ // the violin plays its own part, or the melody of a piano piece; strings, fingers and bow are worked out by the engine
    const v=cur.vio??=(()=>{const q=solo({notes:cur.base,lines:cur.lines}); if(cur.xml&&q.own)slurs(cur.xml,q.notes); return q})(); const r=v.notes.map(n=>({...n,on:n.on/tempo,off:n.off/tempo})),x=P.expr?express(r):r; E.setSong(x,{title:$('title').value,by:$('by').value,label:P.lab,lead:LEAD}); let sl=0; notes=E.P.notes.map(n=>{const q=n.src.slur||0,o={...n,on:n.on-LEAD,off:n.off-LEAD,end:n.off,tied:q&&q===sl};sl=q;return o}); drawRoll(); sheetFor=null; if(view==='sheet')sheet(); dirty=true; return }
  // a score breathes; a recording already does
  cur.nafas=P.napas&&!cur.audio&&!cur.perf?napas(cur.raw,cur.meta,$('by').value||cur.by):null; const W=main(cur); const r=cur.raw.map(n=>({...n,on:W(n.on)/tempo,off:W(n.off)/tempo})); const x=P.expr&&!cur.audio?express(r):r; notes=cur.perf?x:roll(x); const ends=ring(notes,cur.pedal.map(([t,v])=>[W(t)/tempo,v]),P.pedal); notes.forEach((n,i)=>n.end=ends[i]+LEAD);
  if(E)E.setSong(notes,{title:$('title').value,by:$('by').value,label:P.lab,lead:LEAD}); drawRoll(); sheetFor=null; if(view==='sheet')sheet(); dirty=true }
const jari=()=>'jari-'+cur.key+(cur.duet?'-2':'');
const sit=(n,h)=>{n.hand=h[0]; if(cur.duet)n.pl=h[1]==='2'?2:1}; // give a note to a hand
function open(s){ stop(); endLive(); const same=cur?.key===s.key; s.base??=s.raw.map(n=>({...n})); cur=s; terakhir[P.alat]={s,pos:0}; s.raw.forEach((n,i)=>{n.id=i}); // who plays: one person or two. A recording of one piano is one person unless told otherwise
  s.duet=players(s.raw,s.lines,mem.get('pemain-'+s.key,s.perf?1:0)); playable(s.raw); press('pl','v',s.duet?'2':'1'); const fx=mem.get(jari(),{}); for(const i in fx)if(s.raw[i]){if(fx[i].f)s.raw[i].fx=fx[i].f; if(fx[i].h){sit(s.raw[i],fx[i].h);s.raw[i].hx=1}}
  $('title').value=s.title||''; $('by').value=s.by||''; tempo=1; $('tempo').value=100; $('tv').textContent='100%'; build(); if(!same)pos=0; const T=E.total; $('from').value='0:00'; $('to').value=mmss(Math.min(T,45)); est(); resetLabel(); toast(''); closePop(); $('sr').hidden=!s.audio; tempoUI(); $('sxr').hidden=$('ml').hidden=!!s.xml; $('mx').hidden=!s.xml; $('mh').hidden=!s.perf; $('m0').textContent=s.perf?'Tebak otomatis':'Sesuai file'; $('nt').textContent=s.title||'Tanpa judul'; if(bio())P.lagu=s.key; $('hc').hidden=false; $('hc').replaceChildren('Kembali',Object.assign(document.createElement('span'),{textContent:' ke '+(s.title||'lagu tadi')})); $('out').hidden=true; blob=null; libRow(); const bo=mem.get('birama-'+s.key,{}); $('meter').value=bo.meter||'';
  document.querySelectorAll('#songs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===s.key)); info(); credit() }
function info(){ $('info').textContent=(cur.by?cur.by+', ':'')+notes.length+' not' }
function credit(){ const s=cur; $('cred').textContent=(s.lic?`Partitur: ${s.ed?s.ed+', ':''}${s.src||'Mutopia Project'}, ${s.lic}. `+(s.lic==='CC0'?'':'Cantumkan nama ini jika videonya kamu unggah. '):'')+(s.audio?'Pembaca audio: Transkun oleh Yujia Yan dan Zhiyao Duan, lisensi MIT. ':'')+'Partitur digambar dengan Verovio. '+(bio()?'Suara biola: VSCO 2 Community Edition oleh Versilian Studios, CC0.':'Suara piano: Salamander Grand Piano oleh Alexander Holm, CC BY 3.0. Cantumkan saat mengunggah video.') }
const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer;
function preset(id){ const s=songs.find(x=>x.id===id)||songs[0]; const r=readMidi(bytes(s.mid)); P.song=s.id; save(); open({key:s.id,bawaan:true,title:s.title,by:s.by,lic:s.lic,ed:s.ed,raw:r.notes,pedal:r.pedal,how:r.how,meta:r.meta,lines:r.lines}) }
async function presetBiola(s){ const r=readXml(await assetText('biola/lagu/'+s.id+'.musicxml')); open({key:s.id,bawaan:true,title:s.title,by:s.by,raw:r.notes,pedal:r.pedal,how:r.how,meta:r.meta,lines:r.lines,xml:r.xml}) }
// What each instrument needs, fetched once and only when it is needed. The sound comes after the picture: nobody waits for it before pressing play.
const satu=f=>{let p=null; return ()=>p??=f().catch(e=>{p=null;throw e})}, sunyi=()=>new OfflineAudioContext(2,1,44100);
const tangan=satu(async()=>hand_=JSON.parse(await assetText('hand.json'))), huruf=satu(()=>Promise.race([Promise.all(['500 40px Lora','italic 600 40px Lora','400 40px Lora','700 40px Poppins'].map(f=>document.fonts.load(f).catch(()=>{}))),new Promise(r=>setTimeout(r,2500))]));
const suaraPiano=satu(()=>piano.load(sunyi())), suaraBiola=satu(()=>violin.load(sunyi())), bunyi=()=>bio()?suaraBiola():suaraPiano();
const pianoReady=satu(async()=>{ const [h]=await Promise.all([tangan(),huruf()]); try{EG.piano=new Engine($('c'),...size(Q),h,[{m:60,on:0,off:1,vel:60,hand:'R'},{m:48,on:0,off:1,vel:60,hand:'L'}],{lead:LEAD,speed:.27,border:false,label:P.lab,title:'',by:''}); EG.piano.kamera=P.kamera}catch(e){throw Error('Browser ini tidak bisa menampilkan grafis 3D (WebGL 2). Coba Chrome atau Edge di laptop.',{cause:e})} });
const bahanBiola=satu(()=>Promise.all([import('./biola/adegan.js'),...['lengan','kiri'].map(f=>assetText('biola/'+f+'.json').then(JSON.parse))]));
const violinReady=satu(async()=>{ const [[m,arm,kiri],h]=await Promise.all([bahanBiola(),tangan(),huruf()]); EG.biola=new m.ViolinEngine($('cb'),...size(Q),{...h,arm,kiri},[],{lead:LEAD,speed:.2,border:false,label:P.lab,title:'',by:''}); EG.biola.setView(P.sudut) });
const siapkan=()=>bio()?violinReady():pianoReady();
// each instrument has its own songs, and comes back to the one it had. A score the player brought is played by both.
const terakhir={};
async function laguAwal(){ if(!bio())return preset(P.song); await daftar; await buka(rak.lagu.find(x=>x.id===P.lagu)??rak.lagu[0]) }
function dress(){ const b=bio(); document.documentElement.dataset.alat=P.alat; tabAlat(); $('c').hidden=b; $('cb').hidden=!b; $('looks').innerHTML=LOOK.map(([k,t])=>`<button data-v="${k}"><img src="${look(k)}" alt="" width="400" height="241"><span>${t}</span></button>`).join(''); press('looks','v',P.look); $('sudut').innerHTML=SUDUT.map(([k,t])=>`<button data-v="${k}"><img src="${pic(b?'biola/look/'+k+'.jpg':'look/kamera-'+k+'.jpg')}" alt="" width="300" height="268"><span>${t}</span></button>`).join(''); press('sudut','v',b?P.sudut:P.kamera); tema(); if(siapRak){lib.pindah();daftarMilik()} }
let siapRak=false; // the shelves exist once the page is read
// from one screen to the next: the header stays where it is, the rest leaves and arrives on the side its tab lies on (view transitions; a browser without them just changes). f makes the change at once. klik: only the tab that was asked for last still counts.
let alih=null,klik=0; const URUTAN=['piano','biola','gitar'],sisi=(a,b)=>URUTAN.indexOf(b)>URUTAN.indexOf(a)?'kanan':'kiri';
function ganti(arah,f){ const d=document.documentElement; if(!document.startViewTransition||document.hidden||matchMedia('(prefers-reduced-motion:reduce)').matches){f();return Promise.resolve()} d.dataset.alih=arah; const t=document.startViewTransition(()=>{f()}),akhir=t.finished.catch(()=>{}).then(()=>{if(alih===akhir){alih=null;delete d.dataset.alih}}); t.ready.catch(()=>{}); alih=akhir; return t.updateCallbackDone }
let turn=0; async function setAlat(a){ if(a===P.alat&&E===EG[a]||busy||hearing)return; const me=++turn,home_=!$('home').hidden; stop(); endLive(); closePop(); fail(''); if(terakhir[P.alat])terakhir[P.alat].pos=pos; P.alat=a; save(); dress(); setMode('score');
  try{ if(!EG[a]){$('msgt').textContent=bio()?'Menyetel biola':'Menyetel piano';$('msg').hidden=false} await alih; if(me!==turn)return; await siapkan(); if(me!==turn)return; E=EG[a]; E.opt.label=P.lab; shape(); if(terakhir[a]){const t=terakhir[a].pos;open(terakhir[a].s);pos=clamp(t,0,E.total)} else {await laguAwal(); if(me!==turn)return; pos=Math.min(LEAD+3.1,E.total)} $('msg').hidden=true; dirty=true }
  catch(e){ console.error(e); $('msg').hidden=true; if(me===turn){ const b=a==='biola'?'piano':'biola'; P.alat=b; save(); E=EG[b]; dress(); if(terakhir[b])open(terakhir[b].s); fail((a==='biola'?'Biola':'Piano')+' gagal dimuat. Cek internet, lalu coba lagi.') } } }
document.querySelectorAll('.alat').forEach(b=>b.onclick=e=>{const a=e.target.closest('button')?.dataset.alat; const dari=P.gitar?'gitar':P.alat; if(a==='gitar')bukaGitar(); else if(a){const ini=++klik,f=()=>{if(ini!==klik)return; tutupGitar();booted.then(()=>{if(ini===klik)setAlat(a)})}; if(a===dari&&!alih||busy||hearing)f(); else {$('home').scrollTop=0;ganti(sisi(dari,a),f).catch(console.error)}}});
document.querySelectorAll('.alat [data-alat=gitar]').forEach(b=>b.onpointerenter=()=>{gitarReady().catch(()=>{})});
// each instrument remembers its own camera
$('sudut').onclick=e=>{const v=e.target.closest('button')?.dataset.v; if(!v||busy)return; P[bio()?'sudut':'kamera']=v; save(); press('sudut','v',v); if(bio())EG.biola?.setView(v); else if(EG.piano)EG.piano.kamera=v; tema(); dirty=true};
// ---- guitar ---- A page of its own for learning, over the other two; everything about it is in gitar/halaman.js, fetched the first time.
let GT=null; const gitarReady=satu(async()=>{ const [m]=await Promise.all([import('./gitar/halaman.js'),huruf()]); GT=new m.HalamanGitar({root:$('gitar'),hd:tangan,pose:satu(()=>assetText('gitar/pose.json').then(JSON.parse)),tunggu,P:P.git,mode,pemain:()=>P.look,alih:ganti,koleksi:()=>assetText('gitar/lagu.json').then(JSON.parse),milik:{ambil:()=>{const l=mem.get('gitar-lagu',[]);return Array.isArray(l)?l:[]},simpan:l=>{mem.set('gitar-lagu',l);return mem.get('gitar-lagu',[]).length===l.length}},simpan:g=>{P.git=g;save()},gagal:t=>toast(t),suara:async()=>{if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();chain=piano.chain(ctx);volume()} await ctx.resume(); return {ctx,chain}}}) });
const tabAlat=()=>document.querySelectorAll('.alat button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.alat===(P.gitar?'gitar':P.alat)));
// the page is fetched first and shown when it is there; langsung: at the start of a visit, with nothing to come from
async function bukaGitar(langsung){ if(busy||hearing)return; const ini=++klik,d=document.documentElement.dataset,dari=P.alat; stop(); endLive(); closePop(); fail(''); P.gitar=true; save(); if(langsung){d.buka='gitar';tabAlat()} try{await tunggu(gitarReady()); if(!P.gitar||ini!==klik)return; if(langsung)GT.tampil(true); else if(d.buka==='gitar')GT.ke('awal'); else await ganti(sisi(dari,'gitar'),()=>{if(!P.gitar||ini!==klik)return; d.buka='gitar'; tabAlat(); GT.tampil(true)})}catch(e){console.error(e); if(!P.gitar)return; tutupGitar(); fail('Gitar gagal dimuat. Cek internet, lalu coba lagi.')} }
function tutupGitar(){ if(!P.gitar)return; P.gitar=false; save(); GT?.tampil(false); delete document.documentElement.dataset.buka; tabAlat() }
// ---- the songs of the violin, four strings full of them ----
const gudang=new Simpanan(); 
// a violin song: four numbers for each note (pitch, start and length in quarter notes, slur), made by alat/biola-lagu
async function laguBiola(l){ const s=JSON.parse(await assetText('biola/lagu/'+l.id+'.json')); open({key:s.id??l.id,bawaan:true,title:s.title,by:s.by,ed:s.ed,lic:s.lic,src:s.src,raw:urai(s),pedal:[],meta:{ts:s.ts,key:s.key,bpm:s.bpm},lines:{names:{v:'Biola'}}}) }
const buka=l=>l.dari==='contoh'?presetBiola(l):laguBiola(l);
async function ambil(l){ if(l.dari==='milik')return openFile(new File([l.data],l.name),null,l); if(l.dari==='library')return lib.muat(l.lib);
  await violinReady(); if(E!==EG.biola)return; await buka(l);
  home(false,true); play(); const v=cur.vio; if(!v.own&&v.dropped)toast(`Biola memainkan melodi lagu ini. ${v.dropped} not di luar jangkauannya dilewati.`) }
let ambilan=false; const rak=new Rak({busy:()=>busy||ambilan||!!hearing,tambah:()=>$('bfile').click(),hapus:l=>buang(l),buka:async l=>{ ambilan=true; fail(''); await tunggu(booted); try{await tunggu(ambil(l))}catch(x){console.error(x);fail('Lagu ini gagal dimuat. Cek internet, lalu coba lagi.')} ambilan=false }});
const daftar=assetText('biola/lagu/rak.json').then(JSON.parse).then(l=>{rak.lagu=l;rak.draw()}).catch(()=>{});
let simpan=[]; async function milik(){ try{ simpan=(await gudang.all()).map(o=>({...o,dari:'milik'})) }catch{ simpan=[] } rak.milik=simpan.filter(o=>o.alat==='biola'); rak.draw(); daftarMilik() }
// what is kept on this device, for the instrument on screen; files from before the two were apart belong to the piano
function daftarMilik(){ const l=simpan.filter(o=>(o.alat||'piano')===P.alat); $('mnone').hidden=l.length>0; $('mlist').replaceChildren(...l.map(o=>{const d=document.createElement('li'),b=document.createElement('button'),t=document.createElement('b'),y=document.createElement('span'),x=document.createElement('button'); t.textContent=o.title; y.textContent=o.by||'Tanpa komposer'; b.append(t,y); b.onclick=()=>{if(!busy)rak.buka(o)}; x.className='text del'; x.textContent='Hapus'; x.setAttribute('aria-label','Hapus '+o.title); x.onclick=()=>{if(!x.dataset.sure){x.dataset.sure=1;x.textContent='Yakin hapus?';x.onblur=()=>{delete x.dataset.sure;x.textContent='Hapus'};return} x.onblur=null; buang(o)}; d.append(b,x); return d})) }
async function buang(o){ try{await gudang.del(o.key)}catch{fail('Lagu belum terhapus. Coba lagi.')} await milik() }
// every score that opens is kept, in this browser only, so it is on the fourth string next time
async function ingat(f,key,title,by,raw,lines,alat=P.alat){ if(f.size>5e6)return; try{ const q=solo({notes:raw.map(n=>({...n})),lines}).notes; await gudang.put({key,alat,name:f.name,title,by,data:await f.arrayBuffer(),at:Date.now(),t:tingkat(q)}); const l=await gudang.all(); for(const o of l.slice(100))await gudang.del(o.key); await milik() }catch(e){ console.warn('Lagu tidak bisa disimpan di browser ini',e) } }
$('bfile').onclick=()=>{ if(!busy){fail('');$('file').click()} };
$('cb').onclick=()=>{ if(busy||!E||!cur)return; playing?stop():play() };
// start over from the file, for another number of players or to drop every change to the fingers
function reopen(){ const was=playing; stop(); open({...cur,raw:cur.base.map(n=>({...n})),title:$('title').value,by:$('by').value}); if(was)play() }
$('pl').onclick=e=>{ const v=+e.target.dataset.v; if(!v||busy||!cur||(v===2)===cur.duet)return; mem.set('pemain-'+cur.key,v); reopen() };
const noAudio='Rekaman biola belum bisa dibaca. Pakai partitur atau MIDI. Untuk rekaman piano, pindah dulu ke Piano.';
const isAudio=f=>{const x=f.name.split('.').pop().toLowerCase(); return /^(mp3|wav|m4a|aac|ogg|opus|flac|webm|mp4|mov)$/.test(x)||/^audio\//.test(f.type)&&!/^(mid|midi|kar)$/.test(x)};
async function readFile(f){ if(f.size>20e6)throw Error('File terlalu besar untuk sebuah partitur.'); const n=f.name,x=n.split('.').pop().toLowerCase(); let r; if(/^(mid|midi|kar)$/.test(x))r=readMidi(await f.arrayBuffer()); else if(x==='mxl')r=readXml(await unzipXml(await f.arrayBuffer())); else if(/^(musicxml|xml)$/.test(x))r=readXml(await f.text()); else if(/^msc[zx]$/.test(x)){const {mscxXml}=await assetModule('musescore.js'); r=readXml(mscxXml(x==='mscz'?await unzipMscx(await f.arrayBuffer()):await f.text()))} else throw Error(/^(pdf|png|jpe?g|webp|heic)$/.test(x)?'Foto dan PDF belum bisa dibaca. Ubah dulu ke MusicXML, misalnya lewat MuseScore atau Audiveris.':'Format ini belum didukung. Pakai rekaman audio, .mid, .mscz, .musicxml, atau .mxl.');
  // a MIDI file has no composer, but its name often does: "Chopin - Nocturne.mid"
  const nm=n.replace(/\.[^.]+$/,'').replace(/_+/g,' ').trim(), cut=/^(\S.{0,40}?) - (.+)$/.exec(nm); return {r,title:r.title||(cut?cut[2]:nm.replace(/-+/g,' ')),by:r.by||(!r.title&&cut?cut[1]:'')} }
async function openFile(f,saved,punya){ if(hearing)return; await booted; fail(''); try{ if(isAudio(f)){ if(bio())throw Error(noAudio); return hear(f) } const {r,title,by}=await readFile(f);
    const key=punya?.key??(bio()?'v-':'f-')+f.name+'-'+f.size; if(!saved)ingat(f,key,punya?.title||title,punya?punya.by:by,r.notes,r.lines);
    open({key:saved?'l-'+saved.key.slice(0,24):key,file:f.name,src:saved?null:f,saved:!!saved,title:saved?.title||punya?.title||title,by:saved?saved.by:punya?punya.by:by,raw:r.notes,pedal:r.pedal,how:r.how,meta:r.meta,lines:r.lines,xml:r.xml}); home(false,true); play(); if(bio()){const v=cur.vio; if(notes.length<3)toast('Lagu ini hampir tidak punya nada di jangkauan biola.'); else if(!v.own)toast('Biola memainkan melodi lagu ini.'+(v.dropped?` ${v.dropped} not di luar jangkauannya dilewati.`:''))} else if(cur.duet&&!r.lines?.xml)toast('Terbaca sebagai duet. Kalau ini untuk satu orang, ubah di bagian Pemain.'); else if(r.how==='split')toast('File ini satu jalur, jadi pembagian tangan kiri dan kanannya kutebak.') }catch(e){if(saved)throw e; fail(e.message||'File ini tidak bisa dibaca.')} }
const lib=new Library({read:readFile,unzip:unzipAll,open:openFile,busy:()=>busy||!!hearing,ubah:l=>{rak.pus=l.map(s=>({title:s.title,by:s.by,dari:'library',lib:s}));rak.draw()},tampil:()=>lemari(true),alat:()=>P.alat}); siapRak=true;
const lemari=on=>{const d=$('lemari'); if(on&&!d.open)d.showModal(); else if(!on&&d.open)d.close()};
$('lbuka').onclick=()=>{if(!busy&&!hearing)lemari(true)}; $('ltutup').onclick=()=>lemari(false); $('lemari').onclick=e=>{if(e.target===$('lemari'))lemari(false)};
function libRow(){ $('slr').hidden=!lib.email||!cur||!!cur.lic||!!cur.bawaan; const d=!!cur?.saved; $('sl').disabled=d; $('sl').textContent=d?'Tersimpan':'Simpan' }
$('sl').onclick=async()=>{ const s=cur; if(!s||s.saved)return; $('sl').disabled=true; try{ const f=s.src||new File([writeMidi(s.raw,s.pedal,$('title').value)],($('title').value||'Lagu')+'.mid'), t=$('title').value.trim(), y=$('by').value.trim(); await lib.put(f,{title:t,by:y}); s.saved=true; toast(`${t||'Lagu ini'} tersimpan di library.`) }catch(e){ toast('Belum tersimpan: '+(e.message||'coba lagi')+'.',true) } libRow() };
// several files at once go to the library, one file is opened
const dropped=l=>{ const f=[...l]; if(!f.length||busy)return; if((f.length>1||/\.zip$/i.test(f[0].name))&&lib.on){ home(true); fail(''); lemari(true); if(!lib.email){lib.say('Masuk dulu untuk menyimpan beberapa file sekaligus.',true);return} lib.add(f); return } openFile(f[0]) };

// ---- recording -> notes ----
let hearing=null;
async function hear(f){ if(hearing||busy)return; await booted; stop(); endLive(); home(true); fail(''); setMode('audio'); const say=t=>$('as').textContent=t; const ac=hearing=new AbortController(); $('ah').textContent='Mendengarkan '+f.name; $('hc').hidden=true; $('ap').value=0; const t0=performance.now();
  try{ say('Membuka rekaman'); if(f.size>300e6)throw Error('File terlalu besar. Potong dulu, maksimal 300 MB.'); let au; try{au=await decode(await f.arrayBuffer())}catch{throw Error('Rekaman ini tidak bisa dibuka. Coba simpan sebagai MP3 atau WAV.')} if(au.duration<1)throw Error('Rekamannya terlalu pendek.'); if(au.duration>1200)throw Error('Rekaman lebih dari 20 menit. Potong dulu per lagu.');
    const r=await listen(au,(s,p,left)=>{ $('ap').value=s==='unduh'?p*.08:.08+p*.92; say(s==='unduh'?'Menyiapkan pembaca audio':p<1?`Mendengarkan ${mmss(au.duration*p)} dari ${mmss(au.duration)}`+(left>4?`, sisa sekitar ${mmss(left)}`:''):'Menyusun not') },ac.signal); if(ac.signal.aborted)throw new DOMException('','AbortError');
    const n=tidy(r.notes); if(n.length<3)throw Error('Hampir tidak ada nada piano yang terdengar di rekaman ini.'); const a0=Math.min(...n.map(q=>q.on)); const o=finish(n,r.pedal); open({key:'a-'+f.name+'-'+f.size,file:f.name,title:f.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim(),by:'',raw:o.notes,pedal:o.pedal,how:o.how,perf:true,audio:au,a0}); home(false); toast(`Selesai, ${n.length} not terbaca. Pembagian tangannya kutebak otomatis.`); $('play').focus() }
  catch(e){ unload(); setMode('score'); $('hc').hidden=!cur; if(e.name!=='AbortError')fail(e.message||'Rekaman ini gagal dibaca. Coba rekaman lain.') }
  hearing=null }
$('afile').onchange=e=>{const f=e.target.files[0]; e.target.value=''; if(f)hear(f)}; $('ax').onclick=()=>{hearing?.abort(); unload(); hearing=null; setMode('score'); $('hc').hidden=!cur};
$('src').onclick=e=>{const v=e.target.dataset.v; if(!v||busy)return; const was=playing; stop(); P.src=v; save(); press('src','v',v); if(own()&&tempo!==1){$('tempo').value=100;$('tempo').onchange({target:$('tempo')})} tempoUI(); if(was)play()};
function tempoUI(){ const o=!!own(),v=$('tempo').value; $('tempo').disabled=o; $('tn').hidden=!o; $('pf').hidden=o; $('tv').textContent=v+'%'; $('t100').hidden=v==='100' }

// ---- live ----
let voices=new Map(), susp=new Set(), lt0=0;
const nowLive=()=>live_.time()+0;
async function audioOn(){ if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)(); chain=piano.chain(ctx);volume()} await ctx.resume(); await suaraPiano() }
function volume(){ if(chain)chain.out.gain.value=.9*P.vol; if(orig)orig.g.gain.value=P.vol }
function onLive(e){ if(e.type==='device'){ $('ld').textContent=e.names.length?'Tersambung: '+e.names.join(', ')+'.':'Belum ada piano yang terdeteksi. Cek kabel USB dan nyalakan pianonya. Begitu terbaca, kamu bisa langsung main.'; return }
  if(e.type==='octave'){$('ld').textContent=`Tuts A sekarang C${e.oct}. Z turun, X naik satu oktaf.`;return}
  if(e.type==='pedal'){ if(!e.down){susp.forEach(f=>f());susp.clear()} return }
  if(!E.liveN)return; if(live_?.kb){const k=$('kbm').querySelector(`[data-i="${e.n.m-live_.oct}"]`); k?.classList.toggle('on',e.type==='on')} if(e.type==='on'){E.liveN.push(e.n); if(E.liveN.length>900)E.liveN=E.liveN.slice(-600); if((P.lsnd||live_.kb)&&ctx&&piano.keys){voices.get(e.n.m)?.(); voices.set(e.n.m,piano.press(ctx,chain,e.n.m,e.n.vel))}} else {const f=voices.get(e.n.m); voices.delete(e.n.m); if(f)live_.down?susp.add(f):f()} }
{const W=[0,2,4,5,7,9,11,12,14,16],K='ASDFGHJKL;'; $('kbm').innerHTML=W.map((i,j)=>`<b data-i="${i}">${K[j]}</b>`).join('')+[[1,'W',1],[3,'E',2],[6,'T',4],[8,'Y',5],[10,'U',6],[13,'O',8],[15,'P',9]].map(([i,c,x])=>`<i data-i="${i}" style="left:${x*10}%">${c}</i>`).join('')}
function begin(L,kb){ stop(); closePop(); home(false); toast(''); setView('anim'); live_=L; L.kb=kb; E.startLive(); E.opt.title=E.opt.by=''; E.retitle(); shape(); L.start(); $('l1').hidden=false; $('kbm').hidden=!kb; $('ln').hidden=kb; $('lv').hidden=false; $('app').classList.add('rec'); if(kb)$('ld').textContent='Main dengan keyboard laptop. Z dan X menggeser oktaf.'; document.activeElement?.blur?.() }
function endLive(){ if(!live_)return null; const r=live_.stop(); live_.inputs.forEach(i=>i.onmidimessage=null); if(live_.access)live_.access.onstatechange=null; voices.forEach(f=>f());voices.clear();susp.forEach(f=>f());susp.clear(); live_=null; E.stopLive(); E.opt.title=$('title').value; E.opt.by=$('by').value; E.retitle(); shape(); $('l1').hidden=true; $('lv').hidden=true; $('app').classList.remove('rec'); dirty=true; return r }
function openTake(r){ const o=finish(r.notes.map(n=>({part:'x',m:n.m,vel:n.vel,on:n.on,off:n.off})),r.pedal); open({key:'live-'+r.at,title:'Rekaman live',by:'',raw:o.notes,pedal:o.pedal,how:o.how,perf:true}); home(false); pos=0; play() }
$('lc').onclick=async()=>{ fail(''); await booted; try{ const L=await Live.connect(onLive); if(P.lsnd)await audioOn(); begin(L,false); onLive({type:'device',names:L.inputs.map(i=>i.name||'Piano')}) }catch(e){ if(e.kind==='blocked')$('ls').textContent='Piano lewat kabel tidak bisa dibaca saat aplikasi dibuka di dalam Claude. Buka file "Music Studio.html" di Chrome, lalu sambungkan dari sana. Di sini kamu tetap bisa mencoba lewat keyboard laptop.'; else fail(e.message) } };
$('lk').onclick=async()=>{ fail(''); await booted; await audioOn(); begin(new Live(onLive),true) };
$('le').onclick=()=>{ const r=endLive(); if(!r)return; $('le').blur(); if(!r.notes.length){home(true);setMode('live');fail('Belum ada nada yang dimainkan. Sambungkan lagi, lalu main sesuatu sebelum menekan Selesai.');return} r.at=Date.now(); mem.set('take',{at:r.at,notes:r.notes.map(n=>({m:n.m,vel:n.vel,on:+n.on.toFixed(4),off:+n.off.toFixed(4)})),pedal:r.pedal}); $('ll').hidden=false; openTake(r) };
$('lr').onclick=()=>{ if(!live_)return; const L=live_; L.stop(); voices.forEach(f=>f()); voices.clear(); E.stopLive(); E.startLive(); L.start(); $('lr').blur() };
$('ll').onclick=()=>{const r=mem.get('take',null); if(r)openTake(r)};
$('lsnd').onchange=e=>{P.lsnd=e.target.checked;save(); if(P.lsnd)audioOn()};
addEventListener('keyup',e=>{if(live_?.kb)live_.key(e,false)});

// ---- start screen: three keys ----
function setMode(m){ for(const k of ['audio','live','score'])$('p-'+k).hidden=k!==m; document.querySelectorAll('#mode button').forEach(b=>b.classList.toggle('on',b.dataset.v===m&&m!=='score')) }
let came=null; function home(on,song){ const h=$('home'); if(on===!h.hidden)return; if(on){stop();closePop();toast('');came=document.activeElement}else lemari(false); h.hidden=!on; $('app').inert=on; $('err').hidden=true; if(on){setMode('score');h.scrollTop=0;(bio()?$('bfile'):h.querySelector('#mode button')).focus({preventScroll:true})} else{dirty=true;(!song&&came?.isConnected&&!$('app').hidden?came:$('play')).focus?.({preventScroll:true})} }
$('hb').onclick=()=>{if(!busy)home(true)}; $('hc').onclick=()=>home(false); $('lb').onclick=()=>setMode('score'); $('tx').onclick=()=>toast('');
const CHIME={audio:60,live:62,score:64}; async function chime(m){ try{await audioOn(); const up=piano.press(ctx,chain,m,52); setTimeout(up,500)}catch{} }
$('mode').onclick=e=>{const v=e.target.closest('button')?.dataset.v; if(!v||busy||hearing)return; fail(''); if(E&&piano.keys)chime(CHIME[v]); if(v==='live')setMode('live'); else{setMode('score');$(v==='audio'?'afile':'file').click()}};

// ---- settings, one pane at a time ----
function setTab(t){ libRow(); if(!['gaya','suara','simpan'].includes(t))t='gaya'; P.tab=t; save(); document.documentElement.dataset.tab=t; for(const b of document.querySelectorAll('#tabs button,#t-simpan')){const on=b.dataset.v===t; b.setAttribute('aria-selected',on); b.tabIndex=on?0:-1; $(b.dataset.v).hidden=!on} if(E&&cur)est() }
$('tabs').onclick=e=>{if(e.target.dataset.v)setTab(e.target.dataset.v)}; $('t-simpan').onclick=()=>{setTab('simpan');$('simpan').scrollIntoView({block:'nearest'});$('go').focus({preventScroll:true})}; $('tabs').onkeydown=e=>{const l=['gaya','suara','simpan'],d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?2:0; if(d){e.stopPropagation();setTab(l[(l.indexOf(P.tab)+d)%3]);$('t-'+P.tab).focus()}};
function setView(v){ view=v; press('view','v',v); $('sheet').hidden=v!=='sheet'; $('tools').hidden=v!=='sheet'; document.querySelectorAll('.anim').forEach(x=>x.hidden=v==='sheet'||x.id==='fx'&&!$('reset').textContent); $('app').classList.toggle('s',v==='sheet'); closePop(); dirty=true; if(v==='sheet')sheet() }
$('view').onclick=e=>{if(e.target.dataset.v&&!busy){endLive();setView(view==='sheet'?'anim':'sheet')}};

// ---- sheet music ----
let vrv=null, lit=[];
async function engraver(){ return vrv??=(async()=>{const [a,b]=await Promise.all([assetModule('lib/verovio-module.mjs'),assetModule('lib/verovio.mjs')]); return new b.VerovioToolkit(await a.default())})().catch(e=>{vrv=null;throw e}) }
const score=()=>{const b=mem.get('birama-'+cur.key,{}); return writeScore({notes:cur.raw,meta:cur.meta,title:$('title').value,by:$('by').value},{perf:cur.perf,solo:bio()&&cur.bawaan?'Biola':'',meter:b.meter||'',breaks:b.breaks||[]})};
async function sheet(){ if(!cur||sheetFor===cur)return; const me=sheetFor=cur, box=$('sheet'); box.textContent=''; const w=document.createElement('div'); w.className='w'; w.textContent='Menulis partitur'; box.append(w); lit=[]; SH=null; await new Promise(r=>setTimeout(r,30));
  try{ const tk=await engraver(); if(sheetFor!==me||view!=='sheet'){if(sheetFor===me)sheetFor=null;return} const s=cur.xml?{xml:cur.xml,ids:[]}:score(); const W=Math.max(320,box.clientWidth-40), sc=W<700?34:42; tk.setOptions({pageWidth:Math.round(W*100/sc),pageHeight:Math.round(1500*100/sc),scale:sc,adjustPageHeight:true,header:'none',footer:'none',breaks:'auto',pageMarginLeft:20,pageMarginRight:20,pageMarginTop:40,pageMarginBottom:30,spacingStaff:9}); if(!tk.loadData(s.xml))throw Error('Partitur ini tidak bisa digambar.');
    box.textContent=''; const h=document.createElement('h2'); h.textContent=$('title').value; box.append(h); for(const x of [$('by').value,s.kind==='tebakan'?'Draf. Ketukan dan birama ditebak dari permainan.':''])if(x){const b=document.createElement('p');b.className='b';b.textContent=x;box.append(b)}
    for(let p=1,n=tk.getPageCount();p<=n;p++){ const d=new DOMParser().parseFromString(tk.renderToSVG(p),'image/svg+xml').documentElement; d.querySelectorAll('script,foreignObject').forEach(x=>x.remove()); for(const x of [d,...d.querySelectorAll('*')])for(const a of [...x.attributes])if(/^on/i.test(a.name)||/^\s*javascript:/i.test(a.value))x.removeAttribute(a.name); box.append(document.importNode(d,true)); if(p%2===0){await new Promise(r=>setTimeout(r)); if(sheetFor!==me||view!=='sheet'){if(sheetFor===me)sheetFor=null;return}} }
    SH={n:s.ids.map(([id,on,off])=>({el:box.querySelector('#'+id),on,off})).filter(x=>x.el).sort((a,b)=>a.on-b.on),by:new Map(s.ids.map(x=>[x[0],x[1]])),kind:s.kind}; follow(true)
  }catch(e){ sheetFor=null; box.textContent=''; w.textContent='Partitur gagal dibuat: '+(e.message||e); box.append(w) } }
function follow(force){ if(!SH)return; const t=asli(bio()?{}:cur)((pos-LEAD)*tempo), now=SH.n.filter(x=>x.on<=t+.02&&x.off>t); for(const x of lit)if(!now.includes(x))x.el.classList.remove('on'); for(const x of now)x.el.classList.add('on'); lit=now; if(now.length&&(playing||force)){const b=$('sheet').getBoundingClientRect(),r=now[now.length-1].el.getBoundingClientRect(); if(r.bottom>b.bottom-90||r.top<b.top+40)$('sheet').scrollTo({top:$('sheet').scrollTop+r.top-b.top-120,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})} }
$('sheet').onclick=e=>{ const g=e.target.closest?.('g.note'); if(!g||!SH?.by.has(g.id)){closePop();return} const on=SH.by.get(g.id); picked=null; $('popt').textContent='Di '+mmss(main(bio()?{}:cur)(on)/tempo+LEAD); $('popf').innerHTML=''; $('popa').textContent='Putar dari sini'; $('poph').textContent='Awal birama'; $('poph').hidden=SH.kind!=='tebakan'; pick={on}; const s=$('stage').getBoundingClientRect(),p=$('pop'); p.hidden=false; p.style.left=clamp(e.clientX-s.left-132,8,s.width-272)+'px'; p.style.top=clamp(e.clientY-s.top+16,8,Math.max(8,s.height-130))+'px' };
let pick=null; function saveBar(f){ const k='birama-'+cur.key,b=mem.get(k,{}); f(b); mem.set(k,b); sheetFor=null; sheet() }
$('meter').onchange=e=>saveBar(b=>{b.meter=e.target.value});
$('sx').onclick=()=>{ if(cur&&!cur.xml)saveFile(fname()+'.musicxml',new Blob([score().xml],{type:'application/vnd.recordare.musicxml+xml'}),fail) };
$('sm').onclick=()=>{ if(cur)saveFile(fname()+'.mid',writeMidi(cur.raw,cur.pedal,$('title').value),fail) };
const fname=()=>($('title').value||'Piano').replace(/[^\p{L}\p{N} ._-]/gu,'').trim()||'Piano';
async function saveFile(name,data,say){ const d=await Promise.race([window.claude?.use?.('downloads')??null,new Promise(r=>setTimeout(r,8000,null))]); if(d){try{await d.save({filename:name,data});say('')}catch(e){if(e.code!=='declined')say(e.code==='too_large'?'File terlalu besar untuk disimpan di sini.':'File belum tersimpan. Coba lagi, atau buka halaman ini di browser laptop.')}} else {const a=document.createElement('a'),u=URL.createObjectURL(data);a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),30000)} }

// ---- transport ----
const now=()=>playing?p0+Math.max(0,ctx.currentTime-c0-(ctx.outputLatency||0)):pos;
let nanti=0; async function play(){ if(busy||!E||live_||playing)return; const ke=++nanti; closePop(); if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)(); chain=piano.chain(ctx);volume()} await ctx.resume(); { const t=setTimeout(()=>toast('Memuat suara',true),250); try{await bunyi()}catch(e){console.error(e);clearTimeout(t);return fail('Suara gagal dimuat. Cek internet, lalu coba lagi.')} clearTimeout(t); if($('tt').textContent==='Memuat suara')toast('') } if(ke!==nanti||playing||busy||live_||!$('home').hidden)return; if(pos>=E.total-.1)pos=0; p0=pos; c0=ctx.currentTime+.06; playing=true; idx=0; orig=null; if(own()){const s=ctx.createBufferSource(),g=ctx.createGain(),o=p0-LEAD+cur.a0; s.buffer=cur.audio; g.gain.value=P.vol; s.connect(g).connect(ctx.destination); s.start(c0+Math.max(0,-o),Math.max(0,o)); orig={s,g}} else for(const n of notes){const on=n.on+LEAD; if(on<pos-.01&&n.end>pos+.05&&pos-on<8)keep(inst().voice(ctx,chain,{...n,on},c0,pos-on))} while(idx<notes.length&&notes[idx].on+LEAD<pos-.01)idx++; icon() }
const keep=s=>{if(s){live.push(s); s.onended=()=>{live=live.filter(x=>x!==s)}}};
function stop(){ nanti++; if(!playing)return; pos=clamp(now(),0,E.total); playing=false; const g=chain.out.gain,t=ctx.currentTime; live.forEach(s=>{try{s.stop(t+.03)}catch{}}); live=[]; if(orig){orig.g.gain.setTargetAtTime(0,t,.012);try{orig.s.stop(t+.08)}catch{}orig=null} dirty=true; icon() }
function seek(t){ const was=playing; stop(); pos=clamp(t,0,E.total); dirty=true; closePop(); if(was)play() }
function icon(){ $('pi').setAttribute('d',playing?'M6 4h4.500v16H6zM13.500 4H18v16h-4.500z':'M7 4l14 8-14 8z'); $('play').setAttribute('aria-label',playing?'Jeda':'Putar'); $('play').classList.toggle('on',playing) }
let lastT=0,acc=0,cnt=0,sm=null;
function steady(ts){ const raw=now(); if(!sm||!lastT||Math.abs(raw-sm.v)>.12){sm={v:raw,ts};return raw} const d=Math.min(.1,(ts-sm.ts)/1000); sm.ts=ts; sm.v+=d; sm.v+=(raw-sm.v)*Math.min(1,d*2.5); return sm.v }
function frame(ts){ requestAnimationFrame(frame); if(busy||!E||!cur||terakhir[P.alat]?.s!==cur)return; if(live_){ E.renderLive(P.look,live_.time()); $('lt').textContent=mmss(live_.time())+(live_.notes.length?', '+live_.notes.length+' not':', mainkan sesuatu'); if(lastT){acc+=ts-lastT;cnt++; if(cnt>=45){if(acc/cnt>36&&Q>360)setQ(Q>720?720:Q>540?540:360);acc=cnt=0}} lastT=ts; return } if(playing){ const t=now(); while(!orig&&idx<notes.length&&notes[idx].on+LEAD<t+.3){const n=notes[idx++],on=n.on+LEAD; keep(inst().voice(ctx,chain,{...n,on},Math.max(ctx.currentTime,c0+on-p0)))} if(t>=E.total){stop();pos=E.total;return} pos=t; dirty=true; show=steady(ts);
    if(lastT){acc+=ts-lastT;cnt++} if(cnt>=45){const a=acc/cnt; const cap=Math.min(1080,Math.ceil(Math.min(layar().clientWidth,layar().clientHeight)*devicePixelRatio*1.1)); if(a>36&&Q>360)setQ(Q>720?720:Q>540?540:360); else if(a<18&&Q<cap&&Q<1080&&!slow)setQ(Q<540?540:Q<720?720:1080); else if(a>36)slow=true; if(a>36)slow=true; acc=cnt=0} }
  lastT=playing?ts:0; if(!dirty)return; dirty=false; if(view==='anim')E.render(P.look,playing?show:pos); else follow(); const k=pos/E.total; $('roll').style.setProperty('--p',k*100+'%'); $('time').textContent=mmss(pos)+' / '+mmss(E.total); $('roll').setAttribute('aria-valuenow',Math.round(k*100)); $('roll').setAttribute('aria-valuetext',$('time').textContent.replace('/','dari')) }
let slow=false,show=0; function setQ(q){Q=q; E.setSize(...size(Q)); dirty=true}

// ---- overview ----
// the whole song at a glance: dabs of paint on the page, lights on the four strings of the fingerboard, or on the lacquer of the piano
const SENAR={terang:['#2f8fd0','#2fa56c','#ec7f1c','#db4468'],gelap:['#6cc4ff','#5fe39a','#ffb13b','#ff6d8c']};
function drawRoll(){ const c=$('rc'),d=devicePixelRatio,w=c.width=Math.max(300,c.clientWidth*d|0),h=c.height=Math.max(44,c.clientHeight*d|0),g=c.getContext('2d'),m=mode(),dark=m==='gelap',V=bio()&&dark; if(!E)return; const row=s=>h*(.125+(3-s)*.25);
  if(V)for(let s=0;s<4;s++){g.fillStyle='#a89c90';const t=(2.6-s*.5)*d;g.fillRect(0,row(s)-t/2,w,t)} if(!notes.length)return; const lo=Math.min(...notes.map(n=>n.m)),hi=Math.max(...notes.map(n=>n.m)),T=E.total,r=Math.max(12,hi-lo),b=(V?7:dark?3.4:5)*d,hex=x=>'#'+x.toString(16).padStart(6,'0'); g.globalAlpha=dark?1:.86;
  for(const n of notes){ g.fillStyle=n.s!==undefined?SENAR[m][n.s]:n.pl?hex(tint(dark?'human_cine':'human_water',n)):dark?(n.hand==='L'?'#79c4ff':'#ffb13b'):n.hand==='L'?'#3f8fc4':'#ee8a2c'; const x=(n.on+LEAD)/T*w,y=V?row(n.s):b+(h-2*b)*(1-(n.m-lo)/r),l=Math.max(3*d,(n.off-n.on)/T*w-1.5*d); g.beginPath(); g.roundRect(x,y-b/2,l,b,Math.min(b,l)/2); g.fill() } }
function range(){ let a=secs($('from').value),b=secs($('to').value); if(isNaN(a))a=0; if(isNaN(b))b=E.total; a=clamp(a,0,E.total-1); b=clamp(b,a+1,E.total); return[a,b] }
function est(){ if(!E||!cur)return; const [a,b]=range(); $('rng').hidden=P.tab!=='simpan'; $('rng').style.left=a/E.total*100+'%'; $('rng').style.width=(b-a)/E.total*100+'%'; $('est').textContent=`Video ${mmss(b-a)}, ${QL[P.q][2]}. Geser penanda emas di garis lagu untuk memilih bagian.`+(b-a>300?' Video sepanjang ini butuh memori besar, lebih aman dibuat per bagian.':'')+(P.fmt==='port'&&b-a>90?' Untuk Reels, biasanya lebih enak di bawah 90 detik.':'') }

// ---- fingers ----
function closePop(){ $('pop').hidden=true; picked=null; pick=null; $('popa').textContent='Otomatis'; $('poph').textContent='Pindah tangan'; $('poph').hidden=false }
function remember(){ const o={}; cur.raw.forEach((n,i)=>{const d={}; if(n.fx)d.f=n.fx; if(n.hx)d.h=who(n); if(d.f||d.h)o[i]=d}); mem.set(jari(),o); resetLabel(); build() }
function resetLabel(){ const k=bio()?0:cur.raw.filter(n=>n.fx||n.hx).length; $('reset').textContent=k?`Kembalikan ${k} not ke otomatis`:''; $('fx').hidden=!k||view==='sheet' }
$('c').onclick=e=>{ if(busy||!E||live_)return; if(playing){stop();return} const r=$('c').getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height,n=E.pick(P.look,x,y); if(!n){$('pop').hidden?play():closePop();return} picked=n; $('popt').textContent=`${NAMES[n.m%12]}${n.m/12-1|0}, ${n.pl?(n.pl===1?'primo, ':'secondo, '):''}tangan ${n.hand==='R'?'kanan':'kiri'}`; $('popf').innerHTML=[1,2,3,4,5].map(i=>`<button data-f="${i}" aria-pressed="${n.f===i}">${i}</button>`).join(''); const s=$('stage').getBoundingClientRect(),p=$('pop'); p.hidden=false; p.style.left=clamp(e.clientX-s.left-132,8,s.width-272)+'px'; p.style.top=clamp(e.clientY-s.top+16,8,Math.max(8,s.height-190))+'px' };
$('popf').onclick=e=>{const f=+e.target.dataset.f; if(!f||!picked)return; cur.raw[picked.id].fx=f; closePop(); remember()};
$('popa').onclick=()=>{ if(pick){const t=main(bio()?{}:cur)(pick.on)/tempo+LEAD-.05;closePop();seek(t);if(!playing)play();return} if(!picked)return; delete cur.raw[picked.id].fx; closePop(); remember() };
$('poph').onclick=()=>{ if(pick){const t=pick.on;closePop();saveBar(b=>{b.breaks=[...(b.breaks||[]).filter(x=>Math.abs(x-t)>.05),t]});return} if(!picked)return; const n=cur.raw[picked.id]; const H=cur.duet?['L2','R2','L','R']:['L','R']; sit(n,H[(H.indexOf(who(n))+1)%H.length]); n.hx=1; delete n.fx; closePop(); remember() };
$('reset').onclick=()=>{ mem.set(jari(),{}); reopen() };

// ---- controls ----
function press(box,attr,v){ document.querySelectorAll('#'+box+' button').forEach(b=>b.setAttribute('aria-pressed',b.dataset[attr]===v)) }
$('looks').onclick=e=>{const b=e.target.closest('button'); if(!b||busy)return; P.look=b.dataset.v; save(); press('looks','v',P.look); tema(); closePop(); dirty=true};
$('shape').onclick=$('fmt').onclick=e=>{const v=e.target.dataset.v; if(!v||busy)return; P.fmt=v; save(); shape(); est()};
$('qual').onclick=e=>{const v=e.target.dataset.v; if(!v||busy)return; P.q=v; save(); press('qual','v',v); est()};
const span=(a,b)=>{$('from').value=mmss(a);$('to').value=mmss(b);est()}; $('rall').onclick=()=>{if(!busy&&E)span(0,E.total)}; $('r30').onclick=()=>{if(!busy&&E){const a=Math.floor(clamp(playing?now():pos,0,Math.max(0,E.total-30)));span(a,Math.min(E.total,a+30))}};
for(const [id,k] of [['ha',0],['hz',1]]){const h=$(id); h.onpointerdown=e=>{if(busy)return;e.stopPropagation();h.setPointerCapture(e.pointerId)}; h.onpointermove=e=>{if(!e.buttons||busy||!h.hasPointerCapture(e.pointerId))return; e.stopPropagation(); const q=$('roll').getBoundingClientRect(),t=clamp((e.clientX-q.left)/q.width,0,1)*E.total,[a,b]=range(); k?span(a,Math.max(a+1,t)):span(Math.min(t,b-1),b)}}
$('vol').oninput=e=>{P.vol=e.target.value/100;$('vv').textContent=e.target.value+'%';volume()}; $('vol').onchange=save;
$('t100').onclick=()=>{$('tempo').value=100;$('tempo').onchange({target:$('tempo')});$('tempo').focus()};
$('cc').onclick=async()=>{const t=$('cred').textContent; try{await navigator.clipboard.writeText(t);toast('Kredit tersalin.')}catch{const g=getSelection(),q=document.createRange();q.selectNodeContents($('cred'));g.removeAllRanges();g.addRange(q);toast('Teksnya sudah dipilih. Tekan Ctrl+C untuk menyalin.')}};
function shape(){ press('fmt','v',P.fmt); press('shape','v',P.fmt); $('app').classList.toggle('v',!land()); document.documentElement.style.setProperty('--ar',land()?16/9:9/16); if(E)E.setSize(...size(Q)); closePop(); dirty=true }
$('lab').onclick=e=>{const v=e.target.dataset.v; if(!v)return; P.lab=v; save(); press('lab','v',v); E.opt.label=v; dirty=true};
$('songs').onclick=async e=>{const b=e.target.closest('button'); if(!b||busy)return; await tunggu(booted); if(bio()||busy)return; preset(b.dataset.id); home(false,true); play()};
$('file').onchange=e=>{const f=e.target.files[0]; e.target.value=''; if(f&&!busy)openFile(f)};
let dr=0; addEventListener('dragenter',e=>{e.preventDefault();dr++;$('drop').hidden=false}); addEventListener('dragover',e=>e.preventDefault()); addEventListener('dragleave',()=>{if(--dr<=0){dr=0;$('drop').hidden=true}}); addEventListener('drop',e=>{e.preventDefault();dr=0;$('drop').hidden=true; if(P.gitar&&GT){ if(e.dataTransfer.files[0])GT.impor(e.dataTransfer.files[0]); return } dropped(e.dataTransfer.files)});
for(const i of ['title','by'])$(i).oninput=()=>{E.opt.title=$('title').value;E.opt.by=$('by').value;E.retitle();$('nt').textContent=$('title').value||'Tanpa judul';dirty=true; if(view==='sheet'){const h=$('sheet').querySelector('h2');if(h)h.textContent=$('title').value}};
for(const i of ['expr','pedal','napas'])$(i).onchange=e=>{P[i]=e.target.checked;save();const t=pos;stop();build();pos=t};
$('tempo').oninput=tempoUI; $('tempo').onchange=e=>{ stop(); const old=tempo; tempo=e.target.value/100; pos=Math.max(0,(pos-LEAD)*old/tempo+LEAD); build(); est(); tempoUI() };
$('from').onchange=$('to').onchange=()=>{const [a,b]=range();$('from').value=mmss(a);$('to').value=mmss(b);est()};
$('play').onclick=()=>playing?stop():play();
const at=e=>{const r=$('roll').getBoundingClientRect(); seek((e.clientX-r.left)/r.width*E.total)}; $('roll').onpointerdown=e=>{if(!busy&&E){$('roll').setPointerCapture(e.pointerId);at(e)}}; $('roll').onpointermove=e=>{if(e.buttons&&!busy&&E)at(e)};
const wide=on=>$('left').classList.toggle('wide',on); $('full').onclick=async()=>{ if(document.fullscreenElement){document.exitFullscreen();return} if($('left').classList.contains('wide')){wide(false);return} try{await $('left').requestFullscreen()}catch{wide(true)} };
addEventListener('keydown',e=>{ if(P.gitar||$('lemari').open)return; if(!$('home').hidden){if(e.key==='Escape'&&cur&&!hearing)home(false);return} if(/^(SELECT|TEXTAREA)$/.test(e.target.tagName)||e.target.tagName==='INPUT'&&e.target.type!=='checkbox'||busy||!E)return; if(live_){if(live_.kb&&(live_.key(e,true)||e.key===' '))e.preventDefault();return} if(e.key===' '&&(e.target.tagName!=='BUTTON'&&e.target.tagName!=='SUMMARY'&&e.target.type!=='checkbox')){e.preventDefault();playing?stop():play()} else if(e.key==='ArrowRight')seek(pos+5); else if(e.key==='ArrowLeft')seek(pos-5); else if(e.key==='f'||e.key==='F')$('full').click(); else if(e.key==='Escape'){closePop();wide(false)} });
let rw=0; const rz=new ResizeObserver(()=>{if(E&&cur)drawRoll(); const w=$('left').clientWidth; if(rw&&Math.abs(w-rw)>40&&view==='sheet'){sheetFor=null;sheet()} rw=w}); rz.observe($('roll'));

// ---- export ----
let cancel=false;
async function exportVideo(){ if(busy){cancel=true;return} if(hearing)return; endLive(); setView('anim'); stop(); closePop(); const [a,b]=range(),[qh,fps]=QL[P.q],[W,H]=size(qh); busy=true; cancel=false; $('app').classList.add('busy'); $('go').textContent='Batalkan'; toast(''); $('ep').hidden=false; $('ep').value=0; $('out').hidden=true; const say=t=>$('est').textContent=t; let out;
  try{ say('Menyiapkan suara'); await bunyi(); const M=await import('mediabunny'); if(!window.VideoEncoder)throw Error('Browser ini belum bisa membuat video. Coba Chrome atau Edge terbaru di laptop.');
    const vc=await M.getFirstEncodableVideoCodec(['avc','hevc','vp9','av1'],{width:W,height:H,bitrate:14e6}); if(!vc)throw Error('Browser ini tidak punya penyandi video untuk ukuran itu. Coba 720p.'); const ac=await M.getFirstEncodableAudioCodec(['aac','opus'],{numberOfChannels:2,sampleRate:48000,bitrate:192e3});
    const oc=new OfflineAudioContext(2,Math.ceil((b-a)*48000),48000),ch=piano.chain(oc); if(own()){const s=oc.createBufferSource(),o=a-LEAD+cur.a0; s.buffer=cur.audio; ch.og=oc.createGain(); s.connect(ch.og).connect(oc.destination); s.start(Math.max(0,-o),Math.max(0,o)); const f=Math.min(.8,(b-a)/4); ch.og.gain.setValueAtTime(1,b-a-f); ch.og.gain.linearRampToValueAtTime(0,b-a)} else for(const n of notes){const on=n.on+LEAD; if(on>=b||n.end<=a)continue; inst().voice(oc,ch,{...n,on},Math.max(0,on-a),Math.max(0,a-on))} const fade=Math.min(.8,(b-a)/4); ch.out.gain.setValueAtTime(.9,b-a-fade); ch.out.gain.linearRampToValueAtTime(0,b-a); if(a>LEAD){ch.out.gain.setValueAtTime(0,0);ch.out.gain.linearRampToValueAtTime(.9,.05)} const pcm=await oc.startRendering();
    E.setSize(W,H); out=new M.Output({format:new M.Mp4OutputFormat({fastStart:'in-memory'}),target:new M.BufferTarget()}); const vs=new M.CanvasSource(layar(),{codec:vc,bitrate:H*W>1.5e6?14e6:8e6,keyFrameInterval:2}); out.addVideoTrack(vs,{frameRate:fps}); let as; if(ac){as=new M.AudioBufferSource({codec:ac,bitrate:192e3}); out.addAudioTrack(as)} await out.start(); const ap=as?as.add(pcm).then(()=>as.close()):null; const n=Math.round((b-a)*fps),t0=performance.now();
    for(let i=0;i<n;i++){ if(cancel)throw Error('batal'); E.render(P.look,a+i/fps); await vs.add(i/fps,1/fps); if(i%5===0){$('ep').value=i/n; const el=(performance.now()-t0)/1000; say(`${Math.round(i/n*100)}%`+(el>3?`, sisa sekitar ${mmss(el/(i+1)*(n-i))}`:'')); await new Promise(r=>setTimeout(r))} }
    vs.close(); await ap; say('Merapikan file'); await out.finalize(); blob=new Blob([out.target.buffer],{type:'video/mp4'}); blob.nm=($('title').value||'Piano').replace(/[^\p{L}\p{N} ._-]/gu,'').trim()+' - '+LOOK.find(l=>l[0]===P.look)[1].replace(',','')+'.mp4'; if($('vid').src)URL.revokeObjectURL($('vid').src); $('vid').src=URL.createObjectURL(blob); $('out').hidden=false; $('out').scrollIntoView({block:'nearest'}); say(`Selesai, ${(blob.size/1e6).toFixed(1)} MB, ${W} x ${H}.`+(vc!=='avc'||ac!=='aac'?` Browser ini memakai ${vc} dan ${ac||'tanpa suara'}, yang mungkin ditolak Instagram. Coba Chrome atau Edge di Windows atau Mac.`:''));
  }catch(e){ try{await out?.cancel()}catch{} say(e.message==='batal'?'Dibatalkan.':'Gagal: '+(e.message||e)) }
  busy=false; $('app').classList.remove('busy'); $('go').textContent='Buat video'; $('ep').hidden=true; E.setSize(...size(Q)); dirty=true }
$('go').onclick=exportVideo;
$('save').onclick=()=>{ if(blob)saveFile(blob.nm,blob,t=>{if(t)$('est').textContent=t}) };

// ---- start ----
async function boot(st){ Object.assign(P,st?.P||{}); if(P.alat!=='biola')P.alat='piano'; dress(); if(P.gitar)await bukaGitar(true); press('lab','v',P.lab); press('src','v',P.src); press('qual','v',P.q); press('fmt','v',P.fmt); setTab(P.tab); setView('anim'); $('vol').value=P.vol*100; $('vv').textContent=Math.round(P.vol*100)+'%'; $('app').inert=!$('home').hidden; $('lsnd').checked=P.lsnd; $('ll').hidden=!mem.get('take',null); $('expr').checked=P.expr; $('pedal').checked=P.pedal; $('napas').checked=P.napas;
  $('msgt').textContent=bio()?'Menyetel biola':'Menyetel piano'; const alatnya=siapkan(); alatnya.catch(()=>{}); // starts while the lists come in
  try{ const lagu=assetText('songs.json').then(JSON.parse).then(sg=>{ songs=sg; $('songs').innerHTML=songs.map(s=>`<button data-id="${s.id}"><b>${utuh(s.title)}</b><span>${s.by}${s.duet?', duet':''}</span></button>`).join('') });
    await Promise.all([lagu,alatnya]); E=EG[P.alat]; shape(); await laguAwal(); if(st?.t){$('title').value=st.t[0];$('by').value=st.t[1];E.opt.title=st.t[0];E.opt.by=st.t[1];E.retitle();$('from').value=st.t[2];$('to').value=st.t[3];est()} pos=Math.min(LEAD+3.1,E.total); $('msg').hidden=true; dirty=true; ready(); requestAnimationFrame(frame); window.__e=E; if(globalThis.__ASET&&window.top!==window)$('hp').textContent='Ini baru pratinjau. Unduh file ini, lalu buka di Chrome supaya audio, live, dan partitur jalan penuh.';
    bunyi().catch(()=>{}).then(()=>{ if(!navigator.connection?.saveData)setTimeout(()=>(bio()?suaraPiano():Promise.all([bahanBiola(),suaraBiola()])).catch(()=>{}),1500) }) // then, unseen, what the other instrument will want
  }catch(e){ console.error(e); const m=/fetch|import|load|network/i.test(e.message)?'Sebagian aplikasi gagal dimuat. Cek internet, lalu muat ulang halaman ini.':e.message; $('msgt').textContent=m; $('prog').hidden=true; fail(m) } }
milik(); const hot=window.claude?.hot; hot?.snapshot?.(()=>({P,t:[$('title').value,$('by').value,$('from').value,$('to').value]})); lib.start(); hot?.ready?hot.ready(boot):boot(hot?.data);
