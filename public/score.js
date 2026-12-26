// Reads MIDI and MusicXML into one note list: {m,on,off,vel,hand:'R'|'L',f?}
const u=(d,p)=>d.getUint8(p);
export function readMidi(buf){
  const d=new DataView(buf); if(d.byteLength<14||d.getUint32(0)!==0x4d546864)throw Error('Ini bukan file MIDI yang valid.');
  let p=8; const type=d.getUint16(p), nt=d.getUint16(p+2), tpq=d.getUint16(p+4); p=14; if(tpq&0x8000)throw Error('MIDI dengan format waktu SMPTE belum didukung.');
  const vl=()=>{let v=0,b;do{b=u(d,p++);v=v<<7|b&127}while(b&128);return v}, tempo=[[0,500000]], raw=[], ped=[], ts=[], ks=[], names={};
  for(let t=0;t<nt&&p+8<=d.byteLength;t++){ const len=d.getUint32(p+4); p+=8; const end=Math.min(p+len,d.byteLength); let tick=0,st=0,nm=''; const on={};
    while(p<end){ tick+=vl(); let b=u(d,p); if(b>127)p++; if(b<128)b=st; else if(b<240)st=b;
      if(b===255){const ty=u(d,p++),l=vl(); if(ty===0x51)tempo.push([tick,(u(d,p)<<16)|(u(d,p+1)<<8)|u(d,p+2)]); else if(ty===0x58)ts.push([tick/tpq,u(d,p),1<<u(d,p+1)]); else if((ty===3||ty===4)&&!nm)nm=new TextDecoder().decode(new Uint8Array(buf,p,Math.min(l,80,d.byteLength-p))); else if(ty===0x59)ks.push([tick/tpq,d.getInt8(p)]); p+=l; continue}
      if(b>=240){p+=vl();continue} const h=b>>4,c=b&15,a=u(d,p++),v=(h===12||h===13)?0:u(d,p++);
      if(c===9)continue; const k=c+':'+a;
      if(h===9&&v)(on[k]??=[]).push([tick,v]); else if((h===8||h===9)&&on[k]?.length){const [s,vel]=on[k].shift(); if(tick>s)names[t+':'+c]=nm,raw.push({part:t+':'+c,m:a,s,e:tick,vel})} else if(h===11&&a===64)ped.push([tick,v>=64]) }
    p=end }
  tempo.sort((a,b)=>a[0]-b[0]); const T=[]; let s=0,lt=0,q=500000; for(const [k,x] of tempo){s+=(k-lt)*q/tpq/1e6;T.push([k,s,x]);lt=k;q=x}
  const sec=k=>{let lo=0,hi=T.length-1;while(lo<hi){const m=(lo+hi+1)>>1;T[m][0]<=k?lo=m:hi=m-1}return T[lo][1]+(k-T[lo][0])*T[lo][2]/tpq/1e6};
  const by=(a,b)=>a[0]-b[0]; const r=finish(raw.map(n=>({part:n.part,m:n.m,on:sec(n.s),off:sec(n.e),vel:n.vel,q:n.s/tpq,qe:n.e/tpq})),ped.map(([k,v])=>[sec(k),v]).sort((a,b)=>a[0]-b[0])); const uniq=l=>l.sort(by).filter((x,i)=>!i||x[0]!==l[i-1][0]); r.meta={ts:uniq(ts),key:uniq(ks),bpm:6e7/(tempo.find(t=>t[0]>0||t[1]!==500000)?.[1]??500000)}; for(const n of raw)names[n.part]??=''; r.lines={names}; return r }

export function finish(notes,pedal=[]){
  notes=notes.filter(n=>n.m>=21&&n.m<=108&&n.off>n.on); if(!notes.length)throw Error('Tidak ada not piano di file ini.');
  const t0=Math.min(...notes.map(n=>n.on)); notes.forEach(n=>{n.on-=t0;n.off-=t0}); pedal=pedal.map(([t,v])=>[t-t0,v]);
  notes.sort((a,b)=>a.on-b.on||a.m-b.m); const seen={},out=[]; for(const n of notes){const o=seen[n.m]; if(o&&n.on-o.on<.012){o.off=Math.max(o.off,n.off);o.vel=Math.max(o.vel,n.vel);continue} if(o&&o.off>n.on-.02)o.off=Math.max(o.on+.03,n.on-.02); seen[n.m]=n; out.push(n)} notes=out;
  let how='hand'; if(!notes.every(n=>n.hand)){ const by={}; notes.forEach(n=>(by[n.part]??=[]).push(n.m)); const P=Object.entries(by).map(([k,v])=>[k,v.reduce((a,b)=>a+b,0)/v.length]).sort((a,b)=>b[1]-a[1]);
    if(P.length>1){let g=0,c=1; for(let i=1;i<P.length;i++)if(P[i-1][1]-P[i][1]>g){g=P[i-1][1]-P[i][1];c=i} const R=new Set(P.slice(0,c).map(x=>x[0])); notes.forEach(n=>n.hand=R.has(n.part)?'R':'L'); how='track'} else {split(notes);how='split'} }
  return {notes,pedal,how} }

// ---- two players at one piano ----
// hand 'R' or 'L', and pl 1 (primo, the higher part) or 2 (secondo). A solo has no pl.
export const who=n=>n.hand+(n.pl===2?'2':'');
const onsets=notes=>{const g=[]; for(const n of notes){const q=g[g.length-1]; q&&n.on-q[0].on<.035?q.push(n):g.push([n])} return g}, mean=l=>l.reduce((a,n)=>a+n.m,0)/l.length;
// share of moments that two hands could not hold down (a long bass is the pedal's work, so it does not count for long)
export function crowded(notes,hold=.45){ let act=[],bad=0; const G=onsets(notes); for(const g of G){const t=g[0].on; act=act.filter(n=>n.off>t+.03&&t-n.on<hold); act.push(...g); const p=[...new Set(act.map(n=>n.m))].sort((a,b)=>a-b); let h=0; for(let i=0;i<p.length;h++){let j=i; while(j<p.length&&j-i<5&&p[j]-p[i]<=15)j++; i=j} if(h>2)bad++} return bad/G.length }
// everything in one line: deal each chord to four hands, low to high, by what they hold, where they are and how far they reach.
// Pieces lie in different places, so a few starting positions are tried and the easiest to play wins.
export const DEAL={d:.25,far:.3,slack:8,home:.5,span:8,gap:1,keep:.7,side:16};
const HOMES=[[41,54,66,78],[43,57,71,83],[36,52,69,81],[41,60,76,88]];
export function deal(notes,side){ const G=onsets(notes).map(g=>[...g].sort((a,b)=>a.m-b.m)); let best=null; for(const h of HOMES){const c=pass(G,h,side,8); if(!best||c<best.c)best={c,h}} pass(G,best.h,side,28); return notes }
function pass(G,home,side,W){ const N=4,D=DEAL; let S=[{c:home.slice(),held:[[],[],[],[]],cost:0,p:null,cut:null}];
  for(const e of G){ const t=e[0].on, n=e.length, nx=new Map(), cuts=[]; for(let a=0;a<=n;a++)for(let b=a;b<=n;b++)for(let d=b;d<=n;d++)cuts.push([0,a,b,d,n]);
    for(const s of S){ const H=s.held.map(l=>l.filter(q=>q.off>t+.03&&t-q.on<1.6)); for(const k of cuts){ let z=s.cost; const C=s.c.slice(), K=[]; for(let h=0;h<N;h++){ const x=e.slice(k[h],k[h+1]); if(!x.length){K.push(H[h]);continue} const all=[...H[h],...x], ms=all.map(q=>q.m), lo=Math.min(...ms), hi=Math.max(...ms), md=(x[0].m+x[x.length-1].m)/2, d=Math.abs(md-C[h]); z+=Math.max(0,hi-lo-12)*D.span+Math.max(0,all.length-5)*15+d*D.d+Math.max(0,d-D.slack)*D.far+Math.abs(md-home[h])*D.home; if(side)for(const q of x)if(side(q)!==(h%2?'R':'L'))z+=D.side; C[h]=C[h]*D.keep+md*(1-D.keep); K.push(all) } for(let h=1;h<N;h++)z+=Math.max(0,C[h-1]+5-C[h])*D.gap;
        const key=C.map(v=>Math.round(v/2)).join()+'|'+K.map(l=>l.length?l[l.length-1].m:0).join(), o=nx.get(key); if(!o||z<o.cost)nx.set(key,{c:C,held:K,cost:z,p:s,cut:k,e}) } }
    S=[...nx.values()].sort((a,b)=>a.cost-b.cost).slice(0,W) }
  for(let s=S[0];s?.cut;s=s.p)s.e.forEach((n,i)=>{let h=0; while(i>=s.cut[h+1])h++; n.pl=h<2?2:1; n.hand=h%2?'R':'L'}); return S[0].cost }
// mode 0: decide from the file, 1: one player, 2: two players. Returns true for a duet.
export function players(notes,lines,mode=0){ const by={}; notes.forEach(n=>{delete n.pl; (by[n.part]??=[]).push(n)}); const id=Object.keys(by).sort((a,b)=>mean(by[b])-mean(by[a])), nm=k=>lines?.names?.[k]||'';
  const one=id.filter(k=>/primo|\bpemain ?1|\bplayer ?1/i.test(nm(k))), two=id.filter(k=>/secondo|\bpemain ?2|\bplayer ?2/i.test(nm(k))), named=one.length&&two.length&&one.length+two.length===id.length; const group={}; id.forEach(k=>(group[k.split(':')[0]]??=[]).push(k)); const g=Object.values(group), paired=lines?.xml&&(g.length===2&&g.every(x=>x.length===2)||g.length===1&&id.length===4);
  if(mode===1||!mode&&!named&&!paired&&crowded(notes)<.05)return false;
  const sit=(l,pl)=>{const q=l.flatMap(k=>by[k]); q.forEach(n=>n.pl=pl); if(l.length===2){by[l[0]].forEach(n=>n.hand='R');by[l[1]].forEach(n=>n.hand='L')} else {q.sort((a,b)=>a.on-b.on||a.m-b.m); split(q,Math.round(mean(q)))}};
  if(named){sit(one,1);sit(two,2)} else if(paired&&g.length===2){const [a,b]=g.sort((x,y)=>mean(y.flatMap(k=>by[k]))-mean(x.flatMap(k=>by[k]))); sit(a,1);sit(b,2)} else if(id.length===4){sit(id.slice(0,2),1);sit(id.slice(2),2)}
  // two tracks are either the two players, one above the other, or both right hands and both left hands, woven together
  else if(id.length===2){ const G=onsets(notes); let ok=0,all=0; for(let i=0;i<G.length;i+=3){ const t=G[i][0].on; let lo=999,hi=0; for(let k=i;k>=0&&G[k][0].on>t-.6;k--)for(const n of G[k])n.part===id[0]?lo=Math.min(lo,n.m):hi=Math.max(hi,n.m); for(let k=i+1;k<G.length&&G[k][0].on<t+.6;k++)for(const n of G[k])n.part===id[0]?lo=Math.min(lo,n.m):hi=Math.max(hi,n.m); if(lo<999&&hi){all++; if(lo>hi-4)ok++} } if(ok>all*.6){sit([id[0]],1);sit([id[1]],2)} else deal(notes,n=>n.part===id[0]?'R':'L') }
  else deal(notes);
  return true }

// one track only: walk through the piece and give each chord the cheapest split between two hands
export function split(notes,mid=60){ let r=mid+12,l=mid-12,i=0; while(i<notes.length){let j=i; while(j<notes.length&&notes[j].on-notes[i].on<.03)j++; const e=notes.slice(i,j).sort((a,b)=>a.m-b.m); let best=1e9,k=0;
  for(let c=0;c<=e.length;c++){const L=e.slice(0,c),R=e.slice(c); const f=(x,at,pref)=>{if(!x.length)return 0; const a=x[0].m,b=x[x.length-1].m,md=(a+b)/2; return Math.max(0,b-a-12)*6+Math.max(0,x.length-5)*20+Math.abs(md-at)*.5+Math.max(0,pref*(md-mid))*.35}; const v=f(L,l,1)+f(R,r,-1); if(v<best){best=v;k=c}}
  e.forEach((n,q)=>n.hand=q<k?'L':'R'); if(k)l=l*.6+.4*(e[0].m+e[k-1].m)/2; if(k<e.length)r=r*.6+.4*(e[k].m+e[e.length-1].m)/2; i=j} return notes }

const STEP={C:0,D:2,E:4,F:5,G:7,A:9,B:11}, DYN={ppp:22,pp:33,p:46,mp:58,mf:70,f:84,ff:98,fff:112,sf:94,sfz:98,fp:80};
export function readXml(text){ const x=new DOMParser().parseFromString(text,'application/xml'); if(x.querySelector('parsererror')||!x.querySelector('score-partwise'))throw Error('MusicXML tidak terbaca. Simpan sebagai "partwise" lalu coba lagi.');
  const parts=[...x.querySelectorAll('score-partwise > part')], num=(e,s)=>{const q=e.querySelector(s);return q?parseFloat(q.textContent):NaN};
  // play order from the first part: repeats with first and second endings
  const ms=[...parts[0].children].filter(e=>e.tagName==='measure'), info=ms.map(m=>({f:!!m.querySelector('repeat[direction=forward]'),b:!!m.querySelector('repeat[direction=backward]'),e:[...m.querySelectorAll('ending[type=start]')].map(q=>q.getAttribute('number'))[0]})); let en=null; info.forEach((q,i)=>{if(q.e)en=q.e; q.end=en; if(ms[i].querySelector('ending[type=stop],ending[type=discontinue]'))en=null});
  const order=[]; let i=0,start=0,pass=1,guard=0; while(i<ms.length&&guard++<9000){const q=info[i]; if(q.f&&start!==i){start=i;pass=1} if(q.end&&!q.end.split(/[ ,]+/).includes(String(pass))){i++;continue} order.push(i); if(q.b&&pass<2){pass++;i=start;continue} if(q.b){start=i+1;pass=1} i++}
  // measure lengths and tempo in quarter notes
  const len=ms.map(()=>0), TS=[], ev=parts.map((pt,pi)=>{let div=1,vel=64; const M=[...pt.children].filter(e=>e.tagName==='measure'); return M.map((m,mi)=>{let t=0,last=0; const tm=pi===0&&m.querySelector('attributes > time'); if(tm)TS[mi]=[num(tm,'beats')||4,num(tm,'beat-type')||4]; const N=[],TP=[],FR=[]; for(const e of m.children){ if(e.tagName==='attributes'){const v=num(e,'divisions'); if(v)div=v}
      else if(e.tagName==='backup')t-=num(e,'duration')/div; else if(e.tagName==='forward')t+=num(e,'duration')/div;
      else if(e.tagName==='direction'||e.tagName==='sound'){const s=e.tagName==='sound'?e:e.querySelector('sound'); const tp=s&&parseFloat(s.getAttribute('tempo')); if(tp)TP.push([t,tp]); const dy=e.querySelector('dynamics'); if(dy?.firstElementChild&&DYN[dy.firstElementChild.tagName])vel=DYN[dy.firstElementChild.tagName]}
      else if(e.tagName==='note'){ const ch=e.querySelector('chord'),gr=e.querySelector('grace'),du=gr?0:num(e,'duration')/div||0; const at=ch?last:t; if(!ch){last=t;t+=du} if(du>0&&e.querySelector('fermata'))FR.push([at,at+du]); if(e.querySelector('rest'))continue; const p=e.querySelector('pitch'); if(!p)continue; const mm=12*(num(p,'octave')+1)+STEP[p.querySelector('step').textContent.trim()]+(num(p,'alter')||0); const st=num(e,'staff')||1; const f=num(e,'technical > fingering');
        const ty=[...e.querySelectorAll('tie')].map(q=>q.getAttribute('type')); N.push({m:Math.round(mm),t:at,d:gr?.12:e.querySelector('articulations > staccato')?du*.5:du,g:!!gr,vel,st,pi,ts:ty.includes('start'),te:ty.includes('stop'),f:f>=1&&f<=5?f:0})} } len[mi]=Math.max(len[mi]||0,t); return{N,TP,FR}})});
  let q=0; const seq=[],tp=[[0,100]],fr=[],ts=[]; for(const k of order){ let b=k; while(b>0&&!TS[b])b--; const g=TS[b]||[4,4],l=ts[ts.length-1]; if(!l||l[1]!==g[0]||l[2]!==g[1]||Math.abs((q-l[0])%(g[0]*4/g[1]))>1e-6)ts.push([q,...g]); ev.forEach(P=>{const M=P[k]; if(!M)return; M.TP.forEach(([t,v])=>tp.push([q+t,v])); M.FR.forEach(([a,z])=>fr.push([q+a,q+z])); M.N.forEach(n=>seq.push({...n,q:q+n.t}))}); q+=len[k]||0}
  tp.sort((a,b)=>a[0]-b[0]); const beat=b=>{let s=0,lt=0,v=100; for(const [t,w] of tp){if(t>=b)break; s+=(t-lt)*60/v; lt=t; v=w} return s+(b-lt)*60/v};
  // a fermata makes the clock wait: short notes stretch more than long ones; where the parts disagree, the shortest one counts
  const holds=[]; for(const [a,z] of fr.sort((p,r)=>Math.round((p[1]-p[0]-r[1]+r[0])*1e3)||p[0]-r[0]))if(!holds.some(h=>a<h.z-1e-6&&z>h.a+1e-6)){const d=beat(z)-beat(a); holds.push({a,z,k:Math.min(1.2,.6+.6/d)})} const sec=b=>holds.reduce((s,h)=>b<=h.a?s:s+(beat(Math.min(b,h.z))-beat(h.a))*h.k,beat(b));
  seq.sort((a,b)=>a.q-b.q); const open={},out=[]; for(const n of seq){const k=n.pi+':'+n.st+':'+n.m; if(n.te&&open[k]){open[k].e=n.q+n.d; if(!n.ts)delete open[k]; continue} const o={...n,e:n.q+n.d}; out.push(o); if(n.ts)open[k]=o}
  const staves=new Set(seq.map(n=>n.st)).size; const H=n=>staves>1?(n.st===1?'R':'L'):parts.length>1?(n.pi===0?'R':'L'):undefined;
  const r=finish(out.map(n=>({part:n.pi+':'+n.st,m:n.m,on:sec(n.q)-(n.g?.07:0),off:sec(n.e),vel:n.vel,hand:H(n),fx:n.f||undefined,q:n.q,qe:n.e}))); r.meta={ts}; const pn=id=>x.querySelector(`part-list > score-part[id="${CSS.escape(id)}"] > part-name`)?.textContent||''; r.lines={xml:true,names:Object.fromEntries(parts.flatMap((p,i)=>[1,2,3,4,5,6].map(k=>[i+':'+k,pn(p.getAttribute('id')||'')])))}; r.xml=text; r.title=x.querySelector('work-title')?.textContent.trim()||x.querySelector('movement-title')?.textContent.trim(); r.by=x.querySelector('creator[type=composer]')?.textContent.trim(); return r }

async function openZip(buf){ const d=new DataView(buf),dec=new TextDecoder(); let e=buf.byteLength-22; while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--; if(e<0)throw Error('File zip ini rusak.'); let p=d.getUint32(e+16,true); const F={};
  for(let i=0,n=d.getUint16(e+10,true);i<n;i++){const me=d.getUint16(p+10,true),cs=d.getUint32(p+20,true),nl=d.getUint16(p+28,true),xl=d.getUint16(p+30,true),cl=d.getUint16(p+32,true),lo=d.getUint32(p+42,true); F[dec.decode(new Uint8Array(buf,p+46,nl))]={me,cs,lo}; p+=46+nl+xl+cl}
  const raw=async n=>{const f=F[n],o=f.lo+30+d.getUint16(f.lo+26,true)+d.getUint16(f.lo+28,true),b=new Uint8Array(buf,o,f.cs); return f.me?new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()):b.slice()};
  return {F,raw,get:async n=>dec.decode(await raw(n))} }
// the scores inside a zip of many files
export async function unzipAll(buf){ const {F,raw}=await openZip(buf), l=Object.keys(F).filter(n=>/\.(midi?|kar|musicxml|xml|mxl|msc[zx])$/i.test(n)&&!/(^|\/)(\.|__MACOSX)/.test(n)).slice(0,500); const out=[]; for(const n of l)out.push(new File([await raw(n)],n.split('/').pop())); return out }
// the score inside a MuseScore file; its separate parts live in Excerpts/ and are left alone
export async function unzipMscx(buf){ const {F,get}=await openZip(buf); const n=Object.keys(F).filter(k=>/\.mscx$/i.test(k)).sort((a,b)=>a.split('/').length-b.split('/').length)[0]; if(!n)throw Error('Tidak ada partitur di dalam file MuseScore ini.'); return get(n) }
export async function unzipXml(buf){ const {F,get}=await openZip(buf);
  let n; if(F['META-INF/container.xml'])n=/full-path="([^"]+)"/.exec(await get('META-INF/container.xml'))?.[1]; n=F[n]?n:Object.keys(F).find(k=>/\.(xml|musicxml)$/i.test(k)&&!/^META/.test(k)); if(!n)throw Error('Tidak ada partitur di dalam file .mxl ini.'); return get(n) }

// Engraved scores have no touch: add dynamics, voicing and tiny timing differences when the file is flat
export function express(notes){ const vs=new Set(notes.map(n=>n.vel)); if(vs.size>6)return notes.map(n=>({...n})); const med=[...notes].map(n=>n.vel).sort((a,b)=>a-b)[notes.length>>1]; const h=n=>{const s=Math.sin(n*127.1+3.3)*43758.5;return s-Math.floor(s)};
  const out=notes.map(n=>({...n})); out.forEach((n,i)=>{ const near=out.slice(Math.max(0,i-9),i+10).filter(q=>who(q)===who(n)&&Math.abs(q.on-n.on)<.03); const top=near.every(q=>q.m<=n.m),lowest=near.every(q=>q.m>=n.m); const w=out.slice(Math.max(0,i-14),i+15).filter(q=>who(q)===who(n)); const a=w.reduce((s,q)=>s+q.m,0)/w.length; const rise=Math.max(-1,Math.min(1,(n.m-a)/9)); n.vel=Math.round(Math.max(24,Math.min(118,60+(n.vel-med)*.8+rise*8+(n.pl===2?(n.hand==='R'?-9:lowest?-4:-12):n.hand==='R'?(top?9:-9):n.pl?-4:(lowest&&near.length>1?0:-11))+(h(i)-.5)*7))); const roll=near.length>1?(n.m-near[0].m)/12*.006:0; const j=(h(i+.5)-.5)*.010+roll; n.on=Math.max(0,n.on+j); n.off=Math.max(n.on+.04,n.off+j)}); return out.sort((a,b)=>a.on-b.on||a.m-b.m) }

// Pedal as a pianist would use it: change with the bass or when the sound gets muddy, just after the new note is struck.
// Pedal marks in the file win where they exist; a file that marks only a few bars gets the rest filled in.
export function pedalling(notes,pedal,auto){
  const T=notes.reduce((a,n)=>Math.max(a,n.off),0), F=[]; let on=null; for(const [t,v] of pedal){if(v&&on===null)on=t; if(!v&&on!==null){if(t-on>.03)F.push([on,t]);on=null}} if(on!==null)F.push([on,T+1]);
  const cov=F.reduce((a,f)=>a+f[1]-f[0],0)/Math.max(1,T); if(!auto||cov>.25)return F;
  const G=[]; for(const n of notes){const g=G[G.length-1]; g&&n.on-g[0].on<.04?g.push(n):G.push([n])} const c=[]; let seg=[],mud=0,recent=[];
  for(const g of G){ const t=g[0].on, lo=Math.min(...g.map(n=>n.m)), pcs=new Set(seg.map(n=>n.m%12)), last=c.length?c[c.length-1]:-9; recent=recent.filter(n=>t-n.on<.42);
    const bass=lo<=57&&!recent.some(n=>n.m<lo), same=t-last<3.5&&g.every(n=>pcs.has(n.m%12)); for(const n of g)for(const p of seg){const d=Math.abs(n.m-p.m); if((d===1||d===2)&&t-p.on<2.5)mud+=Math.min(n.m,p.m)<60?1:Math.min(n.m,p.m)<72?.5:.13}
    if(!c.length||bass&&!same&&t-last>.25||mud>=2&&t-last>.22){c.push(t);seg=[];mud=0} seg.push(...g); recent.push(...g) }
  const out=[]; let i=0; c.forEach((t,k)=>{const nx=c[k+1]??1e9; let e=t; while(i<notes.length&&notes[i].on<nx-.01){e=Math.max(e,notes[i].off);i++} out.push([k?t+.12:t,Math.min(nx+.05,e+(nx>1e8?1.6:.7))])});
  return out.filter(o=>!F.some(f=>f[0]<o[1]&&f[1]>o[0])).concat(F).sort((a,b)=>a[0]-b[0]) }
// when each note stops sounding. n.ped: the pedal carries it, so the finger is free to leave early
export function ring(notes,pedal,auto){ const S=pedalling(notes,pedal,auto); let k=0; return notes.map(n=>{ n.ped=false; while(k<S.length&&S[k][1]<=n.on+.06)k++; let e=n.off; for(let j=k;j<S.length&&S[j][0]<=n.off+.02;j++)if(S[j][1]>n.on+.06&&(S[j][0]<=n.on+.13||S[j][0]<=n.off-.03)&&S[j][1]>=n.off-.06){e=Math.max(n.off,Math.min(S[j][1],n.on+9));n.ped=true;break} return e }) }
// a staff is not a hand: when one hand would have to span more than it can, give the far notes to the other
export function playable(notes){ if(notes.some(n=>n.pl))return [1,2].reduce((a,p)=>a+reachable(notes.filter(n=>n.pl===p)),0); return reachable(notes) }
function reachable(notes){ let moved=0; const act={R:[],L:[]}; for(let i=0;i<notes.length;){ let j=i; while(j<notes.length&&notes[j].on-notes[i].on<.035)j++; const t=notes[i].on,g=notes.slice(i,j); for(const h of 'RL')act[h]=act[h].filter(n=>n.off>t+.03&&t-n.on<1.6);
  for(const [h,o,sg] of [['R','L',1],['L','R',-1]]){ for(let guard=0;guard<4;guard++){ const mine=g.filter(n=>n.hand===h),all=[...mine,...act[h]]; if(mine.length<1)break; const lo=Math.min(...all.map(n=>n.m)),hi=Math.max(...all.map(n=>n.m)); if(hi-lo<=14&&mine.length<=5)break; const x=mine.reduce((a,n)=>sg*n.m<sg*a.m?n:a); if(sg>0?x.m!==lo:x.m!==hi)break; const other=g.filter(n=>n.hand===o),p=[...other.map(n=>n.m),x.m]; if(Math.max(...p)-Math.min(...p)>15||other.length>=5)break; x.hand=o; moved++ } }
  g.forEach(n=>act[n.hand].push(n)); i=j } return moved }

// wider than any hand: play it from the bottom up, as a pianist would
export function roll(notes,max=16){ for(const h of ['R','L','R2','L2']){const l=notes.filter(n=>who(n)===h); for(let i=0;i<l.length;){let j=i;while(j<l.length&&l[j].on-l[i].on<.035)j++; const g=l.slice(i,j).sort((a,b)=>a.m-b.m); if(g.length>1&&g[g.length-1].m-g[0].m>(g.length>4?13:max)){const st=Math.min(.075,.22/(g.length-1)),t=g[0].on; g.forEach((n,k)=>{n.on=Math.max(0,t-st*(g.length-1)*.5)+st*k; n.off=Math.max(n.off,n.on+.08)})} i=j}} return notes.sort((a,b)=>a.on-b.on||a.m-b.m) }
