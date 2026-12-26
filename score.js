// Reads MIDI and MusicXML into one note list: {m,on,off,vel,hand:'R'|'L',f?}
const u=(d,p)=>d.getUint8(p);
export function readMidi(buf){
  const d=new DataView(buf); if(d.byteLength<14||d.getUint32(0)!==0x4d546864)throw Error('Ini bukan file MIDI yang valid.');
  let p=8; const type=d.getUint16(p), nt=d.getUint16(p+2), tpq=d.getUint16(p+4); p=14; if(tpq&0x8000)throw Error('MIDI dengan format waktu SMPTE belum didukung.');
  const vl=()=>{let v=0,b;do{b=u(d,p++);v=v<<7|b&127}while(b&128);return v}, tempo=[[0,500000]], raw=[], ped=[], ts=[], ks=[];
  for(let t=0;t<nt&&p+8<=d.byteLength;t++){ const len=d.getUint32(p+4); p+=8; const end=Math.min(p+len,d.byteLength); let tick=0,st=0; const on={};
    while(p<end){ tick+=vl(); let b=u(d,p); if(b>127)p++; if(b<128)b=st; else if(b<240)st=b;
      if(b===255){const ty=u(d,p++),l=vl(); if(ty===0x51)tempo.push([tick,(u(d,p)<<16)|(u(d,p+1)<<8)|u(d,p+2)]); else if(ty===0x58)ts.push([tick/tpq,u(d,p),1<<u(d,p+1)]); else if(ty===0x59)ks.push([tick/tpq,d.getInt8(p)]); p+=l; continue}
      if(b>=240){p+=vl();continue} const h=b>>4,c=b&15,a=u(d,p++),v=(h===12||h===13)?0:u(d,p++);
      if(c===9)continue; const k=c+':'+a;
      if(h===9&&v)(on[k]??=[]).push([tick,v]); else if((h===8||h===9)&&on[k]?.length){const [s,vel]=on[k].shift(); if(tick>s)raw.push({part:t+':'+c,m:a,s,e:tick,vel})} else if(h===11&&a===64)ped.push([tick,v>=64]) }
    p=end }
  tempo.sort((a,b)=>a[0]-b[0]); const T=[]; let s=0,lt=0,q=500000; for(const [k,x] of tempo){s+=(k-lt)*q/tpq/1e6;T.push([k,s,x]);lt=k;q=x}
  const sec=k=>{let lo=0,hi=T.length-1;while(lo<hi){const m=(lo+hi+1)>>1;T[m][0]<=k?lo=m:hi=m-1}return T[lo][1]+(k-T[lo][0])*T[lo][2]/tpq/1e6};
  const by=(a,b)=>a[0]-b[0]; const r=finish(raw.map(n=>({part:n.part,m:n.m,on:sec(n.s),off:sec(n.e),vel:n.vel,q:n.s/tpq,qe:n.e/tpq})),ped.map(([k,v])=>[sec(k),v]).sort((a,b)=>a[0]-b[0])); const uniq=l=>l.sort(by).filter((x,i)=>!i||x[0]!==l[i-1][0]); r.meta={ts:uniq(ts),key:uniq(ks),bpm:6e7/(tempo.find(t=>t[0]>0||t[1]!==500000)?.[1]??500000)}; return r }

export function finish(notes,pedal=[]){
  notes=notes.filter(n=>n.m>=21&&n.m<=108&&n.off>n.on); if(!notes.length)throw Error('Tidak ada not piano di file ini.');
  const t0=Math.min(...notes.map(n=>n.on)); notes.forEach(n=>{n.on-=t0;n.off-=t0}); pedal=pedal.map(([t,v])=>[t-t0,v]);
  notes.sort((a,b)=>a.on-b.on||a.m-b.m); const seen={},out=[]; for(const n of notes){const o=seen[n.m]; if(o&&n.on-o.on<.012){o.off=Math.max(o.off,n.off);o.vel=Math.max(o.vel,n.vel);continue} if(o&&o.off>n.on-.02)o.off=Math.max(o.on+.03,n.on-.02); seen[n.m]=n; out.push(n)} notes=out;
  let how='hand'; if(!notes.every(n=>n.hand)){ const by={}; notes.forEach(n=>(by[n.part]??=[]).push(n.m)); const P=Object.entries(by).map(([k,v])=>[k,v.reduce((a,b)=>a+b,0)/v.length]).sort((a,b)=>b[1]-a[1]);
    if(P.length>1){let g=0,c=1; for(let i=1;i<P.length;i++)if(P[i-1][1]-P[i][1]>g){g=P[i-1][1]-P[i][1];c=i} const R=new Set(P.slice(0,c).map(x=>x[0])); notes.forEach(n=>n.hand=R.has(n.part)?'R':'L'); how='track'} else {split(notes);how='split'} }
  return {notes,pedal,how} }

// one track only: walk through the piece and give each chord the cheapest split between two hands
export function split(notes){ let r=72,l=48,i=0; while(i<notes.length){let j=i; while(j<notes.length&&notes[j].on-notes[i].on<.03)j++; const e=notes.slice(i,j).sort((a,b)=>a.m-b.m); let best=1e9,k=0;
  for(let c=0;c<=e.length;c++){const L=e.slice(0,c),R=e.slice(c); const f=(x,at,pref)=>{if(!x.length)return 0; const a=x[0].m,b=x[x.length-1].m,md=(a+b)/2; return Math.max(0,b-a-12)*6+Math.max(0,x.length-5)*20+Math.abs(md-at)*.5+Math.max(0,pref*(md-60))*.35}; const v=f(L,l,1)+f(R,r,-1); if(v<best){best=v;k=c}}
  e.forEach((n,q)=>n.hand=q<k?'L':'R'); if(k)l=l*.6+.4*(e[0].m+e[k-1].m)/2; if(k<e.length)r=r*.6+.4*(e[k].m+e[e.length-1].m)/2; i=j} return notes }

const STEP={C:0,D:2,E:4,F:5,G:7,A:9,B:11}, DYN={ppp:22,pp:33,p:46,mp:58,mf:70,f:84,ff:98,fff:112,sf:94,sfz:98,fp:80};
export function readXml(text){ const x=new DOMParser().parseFromString(text,'application/xml'); if(x.querySelector('parsererror')||!x.querySelector('score-partwise'))throw Error('MusicXML tidak terbaca. Simpan sebagai "partwise" lalu coba lagi.');
  const parts=[...x.querySelectorAll('score-partwise > part')], num=(e,s)=>{const q=e.querySelector(s);return q?parseFloat(q.textContent):NaN};
  // play order from the first part: repeats with first and second endings
  const ms=[...parts[0].children].filter(e=>e.tagName==='measure'), info=ms.map(m=>({f:!!m.querySelector('repeat[direction=forward]'),b:!!m.querySelector('repeat[direction=backward]'),e:[...m.querySelectorAll('ending[type=start]')].map(q=>q.getAttribute('number'))[0]})); let en=null; info.forEach((q,i)=>{if(q.e)en=q.e; q.end=en; if(ms[i].querySelector('ending[type=stop],ending[type=discontinue]'))en=null});
  const order=[]; let i=0,start=0,pass=1,guard=0; while(i<ms.length&&guard++<9000){const q=info[i]; if(q.f&&start!==i){start=i;pass=1} if(q.end&&!q.end.split(/[ ,]+/).includes(String(pass))){i++;continue} order.push(i); if(q.b&&pass<2){pass++;i=start;continue} if(q.b){start=i+1;pass=1} i++}
  // measure lengths and tempo in quarter notes
  const len=ms.map(()=>0), ev=parts.map((pt,pi)=>{let div=1,vel=64; const M=[...pt.children].filter(e=>e.tagName==='measure'); return M.map((m,mi)=>{let t=0,last=0; const N=[],TP=[]; for(const e of m.children){ if(e.tagName==='attributes'){const v=num(e,'divisions'); if(v)div=v}
      else if(e.tagName==='backup')t-=num(e,'duration')/div; else if(e.tagName==='forward')t+=num(e,'duration')/div;
      else if(e.tagName==='direction'||e.tagName==='sound'){const s=e.tagName==='sound'?e:e.querySelector('sound'); const tp=s&&parseFloat(s.getAttribute('tempo')); if(tp)TP.push([t,tp]); const dy=e.querySelector('dynamics'); if(dy?.firstElementChild&&DYN[dy.firstElementChild.tagName])vel=DYN[dy.firstElementChild.tagName]}
      else if(e.tagName==='note'){ const ch=e.querySelector('chord'),gr=e.querySelector('grace'),du=gr?0:num(e,'duration')/div||0; const at=ch?last:t; if(!ch){last=t;t+=du} if(e.querySelector('rest'))continue; const p=e.querySelector('pitch'); if(!p)continue; const mm=12*(num(p,'octave')+1)+STEP[p.querySelector('step').textContent.trim()]+(num(p,'alter')||0); const st=num(e,'staff')||1; const f=num(e,'technical > fingering');
        const ty=[...e.querySelectorAll('tie')].map(q=>q.getAttribute('type')); N.push({m:Math.round(mm),t:at,d:gr?.12:du,g:!!gr,vel,st,pi,ts:ty.includes('start'),te:ty.includes('stop'),f:f>=1&&f<=5?f:0})} len[mi]=Math.max(len[mi]||0,t) } return{N,TP}})});
  let q=0; const seq=[],tp=[[0,100]]; for(const k of order){ev.forEach(P=>{const M=P[k]; if(!M)return; M.TP.forEach(([t,v])=>tp.push([q+t,v])); M.N.forEach(n=>seq.push({...n,q:q+n.t}))}); q+=len[k]||0}
  tp.sort((a,b)=>a[0]-b[0]); const sec=b=>{let s=0,lt=0,v=100; for(const [t,w] of tp){if(t>=b)break; s+=(t-lt)*60/v; lt=t; v=w} return s+(b-lt)*60/v};
  seq.sort((a,b)=>a.q-b.q); const open={},out=[]; for(const n of seq){const k=n.pi+':'+n.st+':'+n.m; if(n.te&&open[k]){open[k].e=n.q+n.d; if(!n.ts)delete open[k]; continue} const o={...n,e:n.q+n.d}; out.push(o); if(n.ts)open[k]=o}
  const staves=new Set(seq.map(n=>n.st)).size; const H=n=>staves>1?(n.st===1?'R':'L'):parts.length>1?(n.pi===0?'R':'L'):undefined;
  const r=finish(out.map(n=>({part:'x',m:n.m,on:sec(n.q)-(n.g?.07:0),off:sec(n.e),vel:n.vel,hand:H(n),fx:n.f||undefined}))); r.xml=text; r.title=x.querySelector('work-title')?.textContent.trim()||x.querySelector('movement-title')?.textContent.trim(); r.by=x.querySelector('creator[type=composer]')?.textContent.trim(); return r }

export async function unzipXml(buf){ const d=new DataView(buf),dec=new TextDecoder(); let e=buf.byteLength-22; while(e>=0&&d.getUint32(e,true)!==0x06054b50)e--; if(e<0)throw Error('File .mxl rusak.'); let p=d.getUint32(e+16,true); const F={};
  for(let i=0,n=d.getUint16(e+10,true);i<n;i++){const me=d.getUint16(p+10,true),cs=d.getUint32(p+20,true),nl=d.getUint16(p+28,true),xl=d.getUint16(p+30,true),cl=d.getUint16(p+32,true),lo=d.getUint32(p+42,true); F[dec.decode(new Uint8Array(buf,p+46,nl))]={me,cs,lo}; p+=46+nl+xl+cl}
  const get=async n=>{const f=F[n],o=f.lo+30+d.getUint16(f.lo+26,true)+d.getUint16(f.lo+28,true),b=new Uint8Array(buf,o,f.cs); return f.me?await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text():dec.decode(b)};
  let n; if(F['META-INF/container.xml'])n=/full-path="([^"]+)"/.exec(await get('META-INF/container.xml'))?.[1]; n=F[n]?n:Object.keys(F).find(k=>/\.(xml|musicxml)$/i.test(k)&&!/^META/.test(k)); if(!n)throw Error('Tidak ada partitur di dalam file .mxl ini.'); return get(n) }

// Engraved scores have no touch: add dynamics, voicing and tiny timing differences when the file is flat
export function express(notes){ const vs=new Set(notes.map(n=>n.vel)); if(vs.size>6)return notes.map(n=>({...n})); const med=[...notes].map(n=>n.vel).sort((a,b)=>a-b)[notes.length>>1]; const h=n=>{const s=Math.sin(n*127.1+3.3)*43758.5;return s-Math.floor(s)};
  const out=notes.map(n=>({...n})); const sm={R:0,L:0}; let cur={R:null,L:null}; out.forEach((n,i)=>{const c=cur[n.hand]; const near=out.slice(Math.max(0,i-6),i+7).filter(q=>q.hand===n.hand&&Math.abs(q.on-n.on)<.03); const top=near.every(q=>q.m<=n.m),lowest=near.every(q=>q.m>=n.m); const w=out.slice(Math.max(0,i-14),i+15).filter(q=>q.hand===n.hand); const a=w.reduce((s,q)=>s+q.m,0)/w.length; const rise=Math.max(-1,Math.min(1,(n.m-a)/9)); n.vel=Math.round(Math.max(24,Math.min(118,60+(n.vel-med)*.8+rise*8+(n.hand==='R'?(top?9:-9):(lowest&&near.length>1?0:-11))+(h(i)-.5)*7))); const roll=near.length>1?(n.m-near[0].m)/12*.006:0; const j=(h(i+.5)-.5)*.010+roll; n.on=Math.max(0,n.on+j); n.off=Math.max(n.on+.04,n.off+j)}); return out.sort((a,b)=>a.on-b.on||a.m-b.m) }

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
export function playable(notes){ let moved=0; const act={R:[],L:[]}; for(let i=0;i<notes.length;){ let j=i; while(j<notes.length&&notes[j].on-notes[i].on<.035)j++; const t=notes[i].on,g=notes.slice(i,j); for(const h of 'RL')act[h]=act[h].filter(n=>n.off>t+.03&&t-n.on<1.6);
  for(const [h,o,sg] of [['R','L',1],['L','R',-1]]){ for(let guard=0;guard<4;guard++){ const mine=g.filter(n=>n.hand===h),all=[...mine,...act[h]]; if(mine.length<1)break; const lo=Math.min(...all.map(n=>n.m)),hi=Math.max(...all.map(n=>n.m)); if(hi-lo<=14&&mine.length<=5)break; const x=mine.reduce((a,n)=>sg*n.m<sg*a.m?n:a); if(sg>0?x.m!==lo:x.m!==hi)break; const other=g.filter(n=>n.hand===o),p=[...other.map(n=>n.m),x.m]; if(Math.max(...p)-Math.min(...p)>15||other.length>=5)break; x.hand=o; moved++ } }
  g.forEach(n=>act[n.hand].push(n)); i=j } return moved }

// wider than any hand: play it from the bottom up, as a pianist would
export function roll(notes,max=16){ for(const h of 'RL'){const l=notes.filter(n=>n.hand===h); for(let i=0;i<l.length;){let j=i;while(j<l.length&&l[j].on-l[i].on<.035)j++; const g=l.slice(i,j).sort((a,b)=>a.m-b.m); if(g.length>1&&g[g.length-1].m-g[0].m>(g.length>4?13:max)){const st=Math.min(.075,.22/(g.length-1)),t=g[0].on; g.forEach((n,k)=>{n.on=Math.max(0,t-st*(g.length-1)*.5)+st*k; n.off=Math.max(n.off,n.on+.08)})} i=j}} return notes.sort((a,b)=>a.on-b.on||a.m-b.m) }
