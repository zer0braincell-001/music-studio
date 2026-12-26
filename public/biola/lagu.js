// Reads a song of alat/biola-lagu. n: pitch, start, length (quarter notes), slur; tempo: [from, quarter notes a minute], so the score's Adagio, Presto and fermatas are kept.
export function urai(s){ const T=s.tempo??[[0,s.bpm]], at=T.map(()=>0); for(let i=1;i<T.length;i++)at[i]=at[i-1]+(T[i][0]-T[i-1][0])*60/T[i-1][1]; const detik=q=>{let i=T.length-1; while(i&&T[i][0]>q)i--; return at[i]+(q-T[i][0])*60/T[i][1]};
  const o=[]; for(let i=0;i<s.n.length;i+=4){ const [m,q,d,sl]=s.n.slice(i,i+4); o.push({m,on:detik(q),off:detik(q+d),vel:75,hand:'R',part:'v',q,qe:q+d,...(sl&&{slur:sl})}) }
  // a new stroke needs a moment of silence before it; under one slur the notes run into each other
  let j=0; for(let i=0;i<o.length;i=j){ j=i+1; while(j<o.length&&o[j].q-o[i].q<1e-3)j++; const nx=o[j]; for(let k=i;k<j;k++){const n=o[k],d=n.off-n.on; if(!(n.slur&&nx&&nx.slur===n.slur))n.off-=Math.min(.085,Math.max(.012,d*.13))} } return o }
