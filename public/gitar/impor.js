// Songs from outside: a chord sheet, MusicXML, MuseScore or MIDI becomes a song for the guitar page, in the format of lagu.js.
import {CHORD,DASAR} from './chord.js';
import {berat} from './lagu.js';
import {one,all,say,attr,tree,un} from '../musescore.js';
const NADA={C:0,D:2,E:4,F:5,G:7,A:9,B:11}, mod=n=>((n%12)+12)%12, alter=s=>[...(s||'')].reduce((a,c)=>a+(/[#♯]/.test(c)?1:-1),0);
const JENIS={major:'',minor:'m',dominant:'7','major-seventh':'maj7','minor-seventh':'m7',diminished:'dim','diminished-seventh':'dim','half-diminished':'ø',augmented:'7','augmented-seventh':'7','major-sixth':'','minor-sixth':'m','dominant-ninth':'7','dominant-11th':'7','dominant-13th':'7','augmented-ninth':'7','major-ninth':'maj7','major-11th':'maj7','major-13th':'maj7','minor-ninth':'m7','minor-11th':'m7','minor-13th':'m7','suspended-fourth':'sus4','suspended-second':'sus2',power:'','major-minor':'m','minor-major':'m',maj69:'',none:null,other:''};
// a root (0 is C) and a kind, as one of the chords this app can show; a half-diminished chord holds the minor chord a third above it
const nama=(r,j)=>j===null||j===undefined?null:j==='ø'?DASAR[mod(r+3)]+'m':DASAR[mod(r)]+j;
// a chord as people type it: "Dbmaj7", "F#m7b5", "G/B", "Asus4", "C9"
export function kenal(t){ const m=/^([A-G])([#b♯♭]?)([^/]*)(\/[A-G][#b♯♭]?|\/9)?$/.exec(t.trim()); if(!m)return null; const r=NADA[m[1]]+alter(m[2]), j=m[3].replace(/[()\s]/g,'').replace(/♭/g,'b').replace(/♯/g,'#').replace(/^(maj|Maj|MA|Δ)/,'M').replace(/^(min|mi|-)/,'m').replace(/^(o7|°7?)/,'dim');
  if(!/^(M?m?(dim|aug|\+|ø)?(M)?\d{0,2}(sus[24]?|add\d+|maj7|M7)*([+#b-]\d+)*)$/.test(j))return null; const k=/^(ø|m7b5)/.test(j)?'ø':/^dim/.test(j)?'dim':/^(aug|\+)/.test(j)?'7':/sus2/.test(j)?'sus2':/sus/.test(j)?'sus4':/^m/.test(j)?(/^m(7|9|11|13)/.test(j)?'m7':'m'):/^M(7|9|11|13)/.test(j)||/maj7|M7/.test(j)?'maj7':/^(7|9|11|13)/.test(j)?'7':''; return /add9/.test(j)&&!k&&CHORD[nama(r,'add9')]?nama(r,'add9'):nama(r,k) }
export const geser=(c,k)=>{ const [,d,j]=/^([A-G][#b]?)(.*)$/.exec(c),n=DASAR[mod(DASAR.indexOf(d)+k)]+j; return CHORD[n]?n:n.replace('add9','') };

// the shift, in semitones, that leaves the easiest chords
export function mudahkan(C){ let best=null; for(let k=-5;k<7;k++){ const l=C.map(([c,n])=>[geser(c,k),n]),b=l.reduce((a,[c,n])=>a+berat(c)*n,0)+[...new Set(l.map(q=>q[0]))].reduce((a,c)=>a+berat(c)*6,0)+Math.abs(k)*.02; if(!best||b<best.b-1e-9)best={b,k} } return best.k }

const rapi=t=>t.replace(/\s+/g,' ').replace(/[|_]/g,'').trim(), suku=(t,terus)=>{ const w=rapi(t).replace(/^\d+[.)]\s*/,''); return /[^\s-]-+$/.test(w)?[w.replace(/-+$/,''),true]:[/^-+$/.test(w)?'':w,terus] }, POLA={3:'D-DUDU',4:'D-DUD-DU'};
export const polaUntuk=(n,delapan)=>delapan?'D---D-':POLA[n]??'D-'.repeat(n);
// chords [quarter, name], syllables [quarter, text, goes on], melody [quarter, length, note], all from the start of a full bar; u: quarters in a beat
function susun({title,by,birama,u,bpm,C,S,M,akhir,gampang,delapan}){ // empty bars in front are left out
  const awal=Math.min(...(M.length?S.concat(M):[]).map(n=>n[0])), buang=isFinite(awal)?Math.floor(awal/u/birama+1e-3)*birama*u:0; if(buang){ C=C.map(([q,...r])=>[Math.max(0,q-buang),...r]); S=S.map(([q,...r])=>[q-buang,...r]); M=M.map(([q,...r])=>[q-buang,...r]); akhir-=buang }
  const total=Math.max(birama,Math.ceil(akhir/u/birama-1e-6)*birama), slot=Array(total).fill(null);
  for(const [q,c] of C){const b=Math.min(total-1,Math.max(0,Math.floor(q/u+.5+1e-6))); if(c)slot[b]=c} let k=slot.find(Boolean); if(!k)throw Error('Tidak ada chord yang terbaca di file ini.'); for(let i=0;i<total;i++)k=slot[i]??=k;
  // for a beginner: no more than two chords in a bar, and no colours that only add a finger
  if(gampang){ const t=birama===4?[0,2]:[0]; for(let i=0;i<total;i+=birama){ const b=slot.slice(i,i+birama); if(b.filter((c,j)=>j&&c!==b[j-1]).length>1)for(let j=0;j<birama;j++)slot[i+j]=b[t.findLast(q=>q<=j)] } for(let i=0;i<total;i++)slot[i]=slot[i].replace(/(m|maj)7$/,(a,j)=>j==='m'?'m':'') }
  const run=[]; slot.forEach(c=>run.at(-1)?.[0]===c?run.at(-1)[1]++:run.push([c,1])); const g=gampang?mudahkan(run):0, kata=Array(total).fill(''); let sisa=false,lalu=-1;
  for(const [q,t,terus] of S){ const b=Math.min(total-1,Math.max(0,Math.floor(q/u+1e-3))), [w,lanjut]=suku(t,terus); if(!w)continue; if(sisa&&b!==lalu&&kata[lalu])kata[lalu]+='-'; kata[b]+=(kata[b]&&!sisa?' ':'')+w; sisa=lanjut; lalu=b }
  const bar=[]; for(let i=0;i<total;i+=birama){ const c=[]; slot.slice(i,i+birama).forEach(q=>c.at(-1)?.[0]===q?c.at(-1)[1]++:c.push([q,1])); bar.push(c.map(([q,n])=>geser(q,g)+(c.length>1?'/'+n:'')).join(',')+':'+kata.slice(i,i+birama).map(w=>w.replaceAll(' ','_')||'.').join(' ')) }
  while(M.length&&bar.length>1&&/^[^:]*:[ .]*$/.test(bar.at(-1))&&!M.some(n=>n[0]/u>=(bar.length-1)*birama))bar.pop();
  const s={title,by,birama,bpm:Math.round(Math.min(220,Math.max(40,bpm))),pola:polaUntuk(birama,delapan),bar:bar.join('|')}; if(g)s.geser=g;
  if(M.length){ const l=M.map(n=>n[2]+g).sort((a,b)=>a-b),o=Math.round((64-l[l.length>>1])/12)*12; s.mel=M.flatMap(([q,d,m])=>[Math.round(q/u*12),Math.max(1,Math.round(d/u*12)),m+g+o]) } return s }
// beats are quarters, except where eighths go by threes; two bars of 2/4 make one of four, a bar of 6/8 makes two of three
const hitung=(a,b)=>b>=8&&a%3===0?{birama:3,u:4/b,delapan:true}:{birama:a*4/b===2?4:a*4/b===6?3:a*4/b,u:1};

// ---- MusicXML ---- the part that has the words or the chords, its repeats played out, the second verse the second time
export function dariXml(text,{gampang=true}={}){ const D=one(tree(text),'score-partwise'); if(!D)throw Error('MusicXML tidak terbaca. Simpan sebagai "partwise" lalu coba lagi.');
  const parts=all(D,'part').map(p=>all(p,'measure')), ada=(p,n)=>p.some(m=>m.k.some(e=>e.n===n||one(e,n))), P=parts.find(p=>ada(p,'lyric'))??parts[0], H=parts.filter(p=>ada(p,'harmony')).sort((a,b)=>(b===P)-(a===P))[0]; if(!P?.length)throw Error('Partitur ini kosong.');
  let ts=null; const G=[]; const baca=p=>{ let div=1; return p.map(m=>{ let t=0,last=0,len=0; const o={c:[],s:[],n:[],bpm:0,ts:null}; for(const e of m.k){
    if(e.n==='attributes'){ div=+say(e,'divisions')||div; const q=one(e,'time'); if(q&&say(q,'beats'))o.ts=[say(q,'beats').split('+').reduce((a,b)=>a+ +b,0),+say(q,'beat-type')||4] }
    else if(e.n==='backup')t-=+say(e,'duration')/div; else if(e.n==='forward')t+=+say(e,'duration')/div;
    else if(e.n==='harmony'){ const r=one(e,'root'); if(r)o.c.push([t+(+say(e,'offset')||0)/div,nama(NADA[say(r,'root-step')]+(+say(r,'root-alter')||0),JENIS[say(e,'kind')]??'')]) }
    else if(e.n==='direction'||e.n==='sound'){ const s=e.n==='sound'?e:one(e,'sound'),v=s&&parseFloat(attr(s,'tempo')); if(v)o.bpm||=v }
    else if(e.n==='note'&&!one(e,'grace')){ const d=(+say(e,'duration')||0)/div,ch=one(e,'chord'),at=ch?last:t; if(!ch){last=t;t+=d} len=Math.max(len,t); const q=one(e,'pitch'); if(!q)continue; const T=all(e,'tie').map(z=>attr(z,'type')); o.n.push({t:at,d,m:12*(+say(q,'octave')+1)+NADA[say(q,'step')]+(+say(q,'alter')||0),v:say(e,'voice')||'1',te:T.includes('stop')}); if(!ch)for(const l of all(e,'lyric')){ const w=all(l,'text').map(z=>un(z.t)).join(' '); if(w.trim())(o.s[+attr(l,'number')||1]??=[]).push([at,w,/begin|middle/.test(say(l,'syllabic')||'')]) } } } o.len=Math.max(len,t); return o }) };
  const A=baca(P), B=H&&H!==P?baca(H):A, info=P.map(m=>{const b=all(m,'barline'),r=b.map(q=>one(q,'repeat')).filter(Boolean),e=b.map(q=>one(q,'ending')).filter(Boolean); return {f:r.some(q=>attr(q,'direction')==='forward'),b:r.some(q=>attr(q,'direction')==='backward'),e:e.filter(q=>attr(q,'type')==='start').map(q=>attr(q,'number'))[0],z:e.some(q=>attr(q,'type')!=='start')}}); let en=null; info.forEach(q=>{ if(q.e)en=q.e; q.end=en; if(q.z)en=null });
  const urut=[]; let i=0,start=0,pass=1,guard=0; while(i<P.length&&guard++<4000){ const q=info[i]; if(q.f&&start!==i){start=i;pass=1} if(q.end&&!q.end.split(/[ ,.]+/).includes(String(pass))){i++;continue} urut.push([i,pass]); if(q.b&&pass<2){pass++;i=start;continue} if(q.b){start=i+1;pass=1} i++ }
  // the metre that lasts longest; a score without one is read from the length of its bars
  const cap={}; A.forEach((m,j)=>{ if(m.ts)ts=m.ts; m.g=ts; if(ts)cap[ts]=(cap[ts]||0)+1 }); if(!ts){ const l={}; A.forEach(m=>{l[m.len]=(l[m.len]||0)+1}); ts=[+Object.entries(l).sort((a,b)=>b[1]-a[1])[0][0]||4,4] } else ts=Object.entries(cap).sort((a,b)=>b[1]-a[1])[0][0].split(',').map(Number);
  const {birama,u,delapan}=hitung(...ts),L=ts[0]*4/ts[1],C=[],S=[],M=[]; let q=0,bpm=0,aneh=0,buka=false; urut.forEach(([j,ke],n)=>{ const m=A[j],h=B[j],l=m.len, nx=urut[n+1]&&A[urut[n+1][0]].len, pv=n&&A[urut[n-1][0]].len, pendek=l<L-.01&&l>0; let isi=l; if(n===0&&pendek)q+=(isi=L)-l; else if(pendek&&!buka&&Math.abs(l+nx-L)<.01)buka=true; else if(buka)buka=false; else if(l!==L){ isi=Math.ceil(l/L-1e-6)*L||L; if(l>0&&m!==A.at(-1))aneh++ }
    const o=n===0&&pendek?q:q; h?.c.forEach(([t,c])=>C.push([o+t,c])); (m.s[ke]??m.s[1]??m.s.find(Boolean)??[]).forEach(([t,...r])=>S.push([o+t,...r])); const v=[...new Set(m.n.map(z=>z.v))].sort()[0], top={}; m.n.filter(z=>z.v===v).forEach(z=>{ if(!top[z.t]||z.m>top[z.t].m)top[z.t]=z }); Object.values(top).sort((a,b)=>a.t-b.t).forEach(z=>{ const w=M.at(-1); if(z.te&&w&&w[2]===z.m&&Math.abs(w[0]+w[1]-o-z.t)<.02)w[1]+=z.d; else M.push([o+z.t,z.d,z.m]) }); if(!C.length&&!H)parts.forEach(()=>0); bpm||=m.bpm; q=(n===0&&pendek?L:o+isi) });
  if(!H){ const semua=[]; parts.forEach(p=>{ const R=p===P?A:baca(p); let q0=0; urut.forEach(([j],n)=>{ const l=A[j].len,o=n===0&&l<L-.01?L-l:q0; R[j]?.n.forEach(z=>semua.push([o+z.t,z.d,z.m])); q0=n===0&&l<L-.01?L:q0+l }) }); C.push(...tebak(semua,q,L)) }
  const W=one(D,'work'),I=one(D,'identification'), title=rapi(say(W,'work-title')||say(D,'movement-title')||''), by=rapi((I?all(I,'creator'):[]).filter(e=>attr(e,'type')==='composer').map(e=>un(e.t))[0]||'');
  const s=susun({title,by,birama,u,delapan,bpm:(bpm||(ts[1]===2?132:birama===3?108:100))*(delapan?(bpm?1/u:1.4):1),C,S,M,akhir:q,gampang}); return Object.assign(s,H?{}:{tebakan:true},aneh?{aneh}:{}) }

// ---- chords from notes ---- for files that carry none: the chord that explains the notes of each half bar best, given the key and its neighbours
const BENTUK=[['',[0,4,7]],['m',[0,3,7]],['7',[0,4,7,10]]], KUNCI=[[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17]], SKALA=[['','m','m','','','m'],[0,2,4,5,7,9]];
export function tebak(N,akhir,L){ if(!N.length)throw Error('Tidak ada not di file ini.'); const w=L===4||L===2?2:L, n=Math.max(1,Math.ceil(akhir/w-1e-6)), H=Array.from({length:n},()=>Array(12).fill(0)), bas=Array(n).fill(null), tot=Array(12).fill(0);
  for(const [q,d,m] of N)for(let i=Math.floor(q/w+1e-6);i<n&&i*w<q+d-1e-3;i++){ const x=Math.min(q+d,(i+1)*w)-Math.max(q,i*w); if(x<=0)continue; H[i][mod(m)]+=x; tot[mod(m)]+=x; if(q<=i*w+.26&&(!bas[i]||m<bas[i]))bas[i]=m }
  let K=null; for(let r=0;r<12;r++)KUNCI.forEach((p,j)=>{ const a=p.reduce((s,v,i)=>s+v*tot[(r+i)%12],0)/Math.hypot(...p); if(!K||a>K.a)K={a,r:j?mod(r+3):r} }); const isi=new Set(SKALA[1].map((t,i)=>mod(K.r+t)+':'+SKALA[0][i])); isi.add(mod(K.r+7)+':7'); isi.add(mod(K.r+4)+':'); isi.add(mod(K.r+4)+':7');
  const Q=[]; for(let r=0;r<12;r++)for(const [j,t] of BENTUK)Q.push({r,j,t:new Set(t.map(x=>mod(r+x))),dalam:isi.has(r+':'+j)}); let lalu=Q.map(()=>0); const jejak=[];
  for(let i=0;i<n;i++){ const z=H[i].reduce((a,b)=>a+b,0)||1, m=Math.max(...lalu),im=lalu.indexOf(m),dari=[]; lalu=Q.map((c,k)=>{ let v=0; H[i].forEach((x,p)=>{v+=x/z*(c.t.has(p)?p===c.r?1.15:1:-.9)}); v+=(c.dalam?.22:-.12)-(c.j==='7'?.12:0)+(bas[i]!==null&&bas[i]<56&&mod(bas[i])===c.r?.3:0); const tetap=lalu[k]>=m-.28; dari[k]=tetap?k:im; return v+(tetap?lalu[k]:m-.28) }); jejak.push(dari) }
  let k=lalu.indexOf(Math.max(...lalu)); const o=[]; for(let i=n-1;i>=0;i--){o.unshift([i*w,nama(Q[k].r,Q[k].j)]); k=jejak[i][k]} return o }
// notes as readMidi gives them, with their place in quarters
export function dariMidi({notes,meta},{gampang=true}={}){ const ts=meta?.ts?.[0]?.slice(1)??[4,4],{birama,u,delapan}=hitung(...ts),L=ts[0]*4/ts[1],N=notes.map(n=>[n.q,n.qe-n.q,n.m]),akhir=Math.max(...N.map(n=>n[0]+n[1])), by={}; notes.forEach(n=>(by[n.part]??=[]).push(n));
  // the tune: the highest line of the highest part that plays a good share of the song
  const cukup=Object.values(by).filter(l=>l.length>=notes.length*.1),m=l=>l.reduce((a,n)=>a+n.m,0)/l.length, top=(cukup.length?cukup:Object.values(by)).sort((a,b)=>m(b)-m(a))[0], M=[]; for(const n of [...top].sort((a,b)=>a.q-b.q||b.m-a.m)){ const w=M.at(-1); if(w&&(n.q-w[0]<.08||n.q<w[0]+w[1]-.1&&n.m<w[2]))continue; if(w&&w[0]+w[1]>n.q)w[1]=n.q-w[0]; M.push([n.q,n.qe-n.q,n.m]) }
  return Object.assign(susun({title:'',by:'',birama,u,delapan,bpm:(meta?.bpm||100)/u,C:tebak(N,akhir,L),S:[],M,akhir,gampang}),{tebakan:true}) }

// ---- chord sheets ---- chords in a line above the words, or [G]between them as ChordPro does. Such a sheet has no rhythm: every chord gets `per` beats, unless bar lines say otherwise.
const LEWAT=/^(\||\||-|–|\/|x\d+|\d+x|%|n\.?c\.?|:?\|:?|\.)+$/i, BAGIAN=/^\s*[[(]?\s*(intro|verse|chorus|bridge|outro|coda|reff?|refrain|interlude|bait|lagu|solo|pre-?chorus|ending|musik|instrumental)\b[^\]\n]*[\])]?\s*:?\s*$/i;
export const barisChord=l=>{ const t=l.replace(/[|()]/g,' ').trim().split(/\s+/).filter(Boolean); return t.length>0&&t.some(kenal)&&t.every(w=>kenal(w)||LEWAT.test(w)) };
export function dariTeks(text,{birama=4,per=0,title='',by='',bpm=0,gampang=true}={}){ const seg=[]; per||=birama; let judul='',oleh='',tab=false; const beri=(c,kata,n=per)=>seg.push({c,kata:kata.trim(),n,mulai:/^\s/.test(kata)});
  const taruh=(lead,l)=>{ if(lead.trim()){ if(seg.length)seg.at(-1).kata=(seg.at(-1).kata+' '+lead.trim()).trim(); else beri(l[0][0],lead,birama) } l.forEach(([c,w])=>beri(c,w)) };
  const G=text.replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ').split('\n').map(l=>l.replace(/\t/g,'        ').trimEnd());
  // bars drawn with lines: the chords between two lines share one bar
  const garis=l=>{ const b=l.split('|').map(q=>q.trim().split(/\s+/).map(kenal).filter(Boolean)).filter(q=>q.length); b.forEach(q=>q.slice(0,birama).forEach((c,i,a)=>beri(c,'',Math.floor((i+1)*birama/a.length)-Math.floor(i*birama/a.length)))) };
  for(let i=0;i<G.length;i++){ const l=G[i]; if(!l.trim())continue; const d=/^\s*\{\s*([\w-]+)\s*:?\s*(.*?)\s*\}\s*$/.exec(l); if(d){ const k=d[1].toLowerCase(),v=d[2]; if(/^(title|t)$/.test(k))judul=v; else if(/^(artist|composer|subtitle|st|a)$/.test(k))oleh||=v; else if(k==='tempo')bpm||=parseFloat(v)||0; else if(/^(sot|start_of_tab)$/.test(k))tab=true; else if(/^(eot|end_of_tab)$/.test(k))tab=false; continue }
    if(tab||/^\s*#/.test(l)||/^\s*[eBGDAE]\s*\|[-\d]/.test(l)||BAGIAN.test(l))continue;
    if(/\[[^\]]+\]/.test(l)&&[...l.matchAll(/\[([^\]]+)\]/g)].some(m=>kenal(m[1]))){ const p=l.split(/\[([^\]]+)\]/),o=[]; for(let j=1;j<p.length;j+=2){ const c=kenal(p[j]); if(c)o.push([c,p[j+1]+(/\S$/.test(p[j+1])&&/^\S/.test(p[j+3]??'')?'-':'')]); else if(o.length)o.at(-1)[1]+=p[j+1] } if(/\|/.test(p.join(''))&&!/[a-z]{2}/i.test(p.filter((_,j)=>j%2===0).join('')))garis(l.replace(/[[\]]/g,' ')); else taruh(p[0]+(/\S$/.test(p[0])&&/^\S/.test(p[2]??'')?'-':''),o); continue }
    if(barisChord(l)){ const nx=G[i+1]??'', kata=nx.trim()&&!barisChord(nx)&&!BAGIAN.test(nx)&&!/^\s*[{[]/.test(nx); if(!kata&&(l.match(/\|/g)||[]).length>1){garis(l);continue} const C=[...l.matchAll(/[^\s|()]+/g)].map(m=>[m.index,kenal(m[0])]).filter(m=>m[1]); if(!kata){C.forEach(([,c])=>beri(c,''));continue} i++; const awal=a=>{while(a>0&&/\S/.test(nx[a]??' ')&&/\S/.test(nx[a-1]??' '))a--; return a}, o=C.map(([a,c],j)=>[c,nx.slice(awal(a),C[j+1]?awal(C[j+1][0]):undefined)]); taruh(nx.slice(0,awal(C[0][0])),o); continue }
    // a chord in the middle of a word belongs to the whole word, because columns on such sheets are only roughly right; words without a chord go on with the last one
    if(seg.length&&!/^https?:/i.test(l.trim()))seg.at(-1).lagi=(seg.at(-1).lagi??[]).concat(l.trim()) }
  if(!seg.length)throw Error('Aku tidak menemukan chord. Tulis chordnya di baris atas lirik, atau di dalam kurung siku seperti [G].');
  const C=[],S=[]; let q=0; for(const s of seg){ C.push([q,s.c]); const bagi=(t,n)=>{ const w=t.split(/\s+/).filter(Boolean); w.forEach((x,i)=>S.push([q+Math.floor(w.length<=n?i:i*n/w.length),x,false])); q+=n }; bagi(s.kata,s.n); (s.lagi??[]).forEach(t=>bagi(t,birama)) }
  return susun({title:title||judul||'Lagu tanpa judul',by:by||oleh,birama,u:1,bpm:bpm||(birama===3?100:92),C,S,M:[],akhir:q,gampang}) }
