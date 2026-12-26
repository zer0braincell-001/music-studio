// Chords for a beginner, without barre. Only the frets are written down, from low E to high E, null: not played. The fingers follow from the frets.
const FRET={Em:[0,2,2,0,0,0],G:[3,2,0,0,0,3],C:[null,3,2,0,1,0],D:[null,null,0,2,3,2],Am:[null,0,2,2,1,0],E:[0,2,2,1,0,0],A:[null,0,2,2,2,0],Dm:[null,null,0,2,3,1],
 Fmaj7:[null,null,3,2,1,0],G7:[3,2,0,0,0,1],E7:[0,2,0,1,0,0],A7:[null,0,2,0,2,0],D7:[null,null,0,2,1,2],C7:[null,3,2,3,1,0],Am7:[null,0,2,0,1,0],Cadd9:[null,3,2,0,3,0],B7:[null,2,1,2,0,2]};
const ARTI={'':'mayor',m:'minor',7:'tujuh',m7:'minor tujuh',maj7:'mayor tujuh',add9:'add sembilan'};
export const MULAI=['Em','G','C','D','Am','E','A','Dm'], LANJUT=['G7','E7','A7','D7','C7','Am7','Cadd9','Fmaj7','B7'];
// Which finger goes where. A lower fret never gets a higher finger; within one fret the thicker string gets the lower finger. The hand sits at the first fret (finger 1 at fret 1, 2 at 2, 3 at 3) unless that would need the little finger, which is weak.
export function jari(senar){ const n=senar.map((fret,s)=>({fret,s})).filter(q=>q.fret>0).sort((a,b)=>a.fret-b.fret||a.s-b.s),o=senar.map(()=>0); if(n.length>4)throw Error('Chord ini perlu barre'); if(!n.length)return o; const p=n.at(-1).fret>4?n[0].fret:1; let best=null;
  const go=(i,f,l,c)=>{ if(i===n.length){if(!best||c<best.c-1e-9)best={c,l};return} for(let k=f+1;k<=4;k++)go(i+1,k,[...l,k],c+Math.abs(k-(n[i].fret-p+1))+(k===4?3:0)+(k===1&&n[i].fret>p?.1:0)) }; go(0,0,[],0); n.forEach((q,i)=>o[q.s]=best.l[i]); return o }
export const CHORD=Object.fromEntries(Object.entries(FRET).map(([k,senar])=>[k,{nama:k,arti:k[0]+' '+ARTI[k.slice(1)],senar,jari:jari(senar),bas:senar.findIndex(q=>q!==null)}]));
export const tekan=c=>c.senar.map((fret,s)=>({s,fret,f:c.jari[s]})).filter(d=>d.fret>0);
export const JARI=['','Telunjuk','Jari tengah','Jari manis','Kelingking'];
// what every finger has to do to get from one chord to the next, the fingers that may stay where they are first
export function pindah(a,b){ const A=Object.fromEntries(tekan(CHORD[a]).map(d=>[d.f,d])),B=Object.fromEntries(tekan(CHORD[b]).map(d=>[d.f,d])),o=[]; for(let f=1;f<5;f++){const p=A[f],q=B[f]; if(!p&&!q)continue; if(p&&q&&p.s===q.s&&p.fret===q.fret)o.unshift({f,tetap:true,teks:`tetap di senar ${6-q.s}, fret ${q.fret}`}); else if(p&&q)o.push({f,teks:p.s===q.s?`geser di senar ${6-q.s} ke fret ${q.fret}`:`pindah ke senar ${6-q.s}, fret ${q.fret}`}); else if(q)o.push({f,teks:`turun ke senar ${6-q.s}, fret ${q.fret}`}); else o.push({f,teks:'angkat'})} return o }
