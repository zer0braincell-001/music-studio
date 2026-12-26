// The camera path for a whole piece: it knows what is coming, so it glides there early and never has to hurry.
// Returns [x, zoom] at 30 steps a second. Both hands stay inside the frame.
export function camera(plan,total,land){ const n=Math.ceil(total*30)+2, H=['R','L'].filter(h=>plan[h]), at=(s,i)=>s[Math.min(n-1,Math.max(0,i))];
  const blur=(a,sec)=>{const r=Math.max(1,Math.round((Math.sqrt(4*(sec*30)**2+1)-1)/2)); let s=a; for(let p=0;p<3;p++){const o=new Float64Array(n); let q=0; for(let j=-r;j<=r;j++)q+=at(s,j); for(let i=0;i<n;i++){o[i]=q/(2*r+1); q+=at(s,i+r+1)-at(s,i-r)} s=o} return s};
  const peak=(a,r)=>{const o=new Float64Array(n),d=[]; let h=0; for(let i=-r;i<n;i++){const k=i+r; if(k<n){while(d.length>h&&a[d[d.length-1]]<=a[k])d.pop(); d.push(k)} if(i>=0){while(d[h]<i-r)h++; o[i]=a[d[h]]}} return o};
  const X=H.map(h=>Float64Array.from({length:n},(_,i)=>plan[h].s*plan[h].X[Math.min(plan[h].X.length-1,i*4)])); const mid=Float64Array.from({length:n},(_,i)=>X.reduce((a,x)=>a+x[i],0)/X.length), c=blur(mid,1.0);
  const lo=land?.80:.585, need=Float64Array.from({length:n},(_,i)=>Math.max(lo,2*Math.max(...X.map(x=>Math.abs(x[i]-c[i])))+(land?.25:.23))); const w=blur(peak(need,75),.95); return Array.from({length:n},(_,i)=>[c[i],w[i]/lo]) }
