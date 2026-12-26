// Chords. Only the frets are written down, from low E to high E, null: not played. The fingers follow from the frets.
const x=null;
const FRET={Em:[0,2,2,0,0,0],G:[3,2,0,0,0,3],C:[x,3,2,0,1,0],D:[x,x,0,2,3,2],Am:[x,0,2,2,1,0],E:[0,2,2,1,0,0],A:[x,0,2,2,2,0],Dm:[x,x,0,2,3,1],
 G7:[3,2,0,0,0,1],E7:[0,2,0,1,0,0],A7:[x,0,2,0,2,0],D7:[x,x,0,2,1,2],C7:[x,3,2,3,1,0],B7:[x,2,1,2,0,2],
 Am7:[x,0,2,0,1,0],Em7:[0,2,0,0,0,0],Dm7:[x,x,0,2,1,1],Bm7:[x,2,0,2,0,2], Fmaj7:[x,x,3,2,1,0],Cmaj7:[x,3,2,0,0,0],Dmaj7:[x,x,0,2,2,2],Emaj7:[0,2,1,1,0,0],Gmaj7:[3,2,0,0,0,2],Amaj7:[x,0,2,1,2,0],
 Csus2:[x,3,0,0,3,3],Dsus2:[x,x,0,2,3,0],Esus2:[0,2,4,4,0,0],Fsus2:[x,x,3,0,1,1],'F#sus2':[x,x,4,1,2,2],'G#sus2':[x,x,6,3,4,4],Gsus2:[3,0,0,0,3,3],Asus2:[x,0,2,2,0,0], Csus4:[x,3,3,0,1,1],Dsus4:[x,x,0,2,3,3],Esus4:[0,2,2,2,0,0],Gsus4:[3,3,0,0,1,3],Asus4:[x,0,2,2,3,0],
 Adim:[x,0,1,2,1,x],Ddim:[x,x,0,1,3,1],Edim:[0,1,2,0,x,x], Cadd9:[x,3,2,0,3,0]};
// Every other chord is a shape that can be moved along the neck: the shape of E with its lowest note on string 6, the shape of A with its lowest note on string 5.
export const DASAR=['C','C#','D','Eb','E','F','F#','G','G#','A','Bb','B'], JENIS=['','m','7','m7','maj7','sus2','sus4','dim'];
const BENTUK={'':[[0,2,2,1,0,0],[x,0,2,2,2,0]],m:[[0,2,2,0,0,0],[x,0,2,2,1,0]],7:[[0,2,0,1,0,0],[x,0,2,0,2,0]],m7:[[0,2,0,0,0,0],[x,0,2,0,1,0]],maj7:[[0,x,1,1,0,x],[x,0,2,1,2,0]],sus2:[null,[x,0,2,2,0,0]],sus4:[[0,2,2,2,0,0],[x,0,2,2,3,0]],dim:[[0,1,2,0,x,x],[x,0,1,2,1,x]]};
DASAR.forEach((d,r)=>JENIS.forEach(j=>{ if(FRET[d+j])return; const [E,A]=BENTUK[j],e=(r+8)%12||12,a=(r+3)%12||12,[b,n]=E&&e<=a?[E,e]:[A,a]; FRET[d+j]=b.map(q=>q===x?x:q+n) }));
const ARTI={'':'mayor',m:'minor',7:'tujuh',m7:'minor tujuh',maj7:'mayor tujuh',sus2:'sus dua',sus4:'sus empat',dim:'diminished',add9:'add sembilan'};
const LAIN={Db:'C#','D#':'Eb',Gb:'F#',Ab:'G#','A#':'Bb'}, pisah=k=>/^([A-G][#b]?)(.*)$/.exec(k);
export const MULAI=['Em','G','C','D','Am','E','A','Dm'], BARRE=['F','Bm','Fm','F#m','Bb','B','Gm','C#m'];
export const dari=d=>[...JENIS.map(j=>d+j),...FRET[d+'add9']?[d+'add9']:[]];
// Which finger goes where. A lower fret never gets a higher finger; within one fret the thicker string gets the lower finger. The hand sits at the first fret (finger 1 at fret 1, 2 at 2, 3 at 3) unless that would need the little finger, which is weak, or the chord lies further up.
// With more notes than fingers, or without any open string, finger 1 lies flat over all strings of the lowest fret: a barre.
export function jari(senar){ const n=senar.map((fret,s)=>({fret,s})).filter(q=>q.fret>0).sort((a,b)=>a.fret-b.fret||a.s-b.s),o=senar.map(()=>0); if(!n.length)return o; const kaki=n.filter(q=>q.fret===n[0].fret),p=n.at(-1).fret>3?n[0].fret:1, bar=kaki.length>1&&(n.length>4||!senar.includes(0)||n[0].fret===1&&kaki.length===2&&kaki[0].s===4)&&!senar.slice(kaki[0].s).includes(0), sisa=bar?n.slice(kaki.length):n, kuat=bar||p>1; if(sisa.length>(bar?3:4))throw Error('Chord ini butuh lebih dari empat jari'); let best=null; if(bar)kaki.forEach(q=>o[q.s]=1);
  const go=(i,f,l,c)=>{ if(i===sisa.length){if(!best||c<best.c-1e-9)best={c,l};return} for(let k=f+1;k<=4;k++){const d=k-(sisa[i].fret-(bar?n[0].fret:p)+1); go(i+1,k,[...l,k],c+(kuat&&d<0?-1.5*d:Math.abs(d))+(k===4&&!kuat?3:0)+(k===1&&sisa[i].fret>p?.1:0))} }; go(0,bar?1:0,[],0); sisa.forEach((q,i)=>o[q.s]=best.l[i]); return o }
export const CHORD=Object.fromEntries(Object.entries(FRET).map(([k,senar])=>{const [,d,j]=pisah(k),f=senar.filter(q=>q>0); return [k,{nama:k,arti:d+' '+ARTI[j],senar,jari:jari(senar),bas:senar.findIndex(q=>q!==x),fret:Math.max(...f)>4?Math.min(...f):1}]}));
// one entry for each finger that presses: string s (0 low E), fret, finger f, and for a barre the last string it covers in ke
export const tekan=c=>{ const o=[]; c.jari.forEach((f,s)=>{ if(!f)return; const d=o.find(q=>q.f===f); if(d)d.ke=s; else o.push({s,fret:c.senar[s],f}) }); return o };
export const kena=(d,s)=>s>=d.s&&s<=(d.ke??d.s), sama=(p,q)=>!!p&&!!q&&p.s===q.s&&p.fret===q.fret&&p.ke===q.ke;
export const letak=d=>d.ke===undefined?`senar ${6-d.s}, fret ${d.fret}`:`rebah di senar ${6-d.s} sampai ${6-d.ke}, fret ${d.fret}`;
export const JARI=['','Telunjuk','Jari tengah','Jari manis','Kelingking'];
// what every finger has to do to get from one chord to the next, the fingers that may stay where they are first
export function pindah(a,b){ const A=Object.fromEntries(tekan(CHORD[a]).map(d=>[d.f,d])),B=Object.fromEntries(tekan(CHORD[b]).map(d=>[d.f,d])),o=[]; for(let f=1;f<5;f++){const p=A[f],q=B[f]; if(!p&&!q)continue; if(sama(p,q))o.unshift({f,tetap:true,teks:'tetap di '+letak(q)}); else if(q?.ke!==undefined)o.push({f,teks:letak(q)}); else if(p&&q)o.push({f,teks:p.s===q.s&&p.ke===undefined?`geser di senar ${6-q.s} ke fret ${q.fret}`:'pindah ke '+letak(q)}); else if(q)o.push({f,teks:'turun ke '+letak(q)}); else o.push({f,teks:'angkat'})} return o }
// what somebody types: "bbm", "Db", "f#min7", "c mayor"
export function cari(t){ t=t.trim().replace(/\s+/g,' '); if(!t)return []; const m=/^([a-g])\s*(#|b(?!arre)|kres|mol)?\s*(.*)$/i.exec(t); if(!m)return []; let d=m[1].toUpperCase()+({kres:'#',mol:'b'}[m[2]?.toLowerCase()]??m[2]?.toLowerCase()??''); d=LAIN[d]??d; if(!DASAR.includes(d))return []; const besar=/^M(?!in|IN)/.test(m[3]); const j=m[3].toLowerCase().replace(/mayor|major/,'maj').replace(/minor|min/,'m').replace(/tujuh/,'7').replace(/\s/g,''), q=besar&&/^m7?$/.test(j)?j.replace('m','maj'):j; const l=dari(d); if(!q)return l; if(q==='maj')return l.filter(k=>k===d||k===d+'maj7'); return l.filter(k=>k.slice(d.length).startsWith(q)) }
