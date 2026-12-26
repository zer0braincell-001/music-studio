// MIDI -> fingering -> wrist path -> finger IK. No rendering code here.
import * as THREE from 'three';
import {who} from './score.js';
export const KW=.0235, PRESS=.04;
const W=[0,0,1,1,2,3,3,4,4,5,5,6], B=[0,1,0,1,0,0,1,0,1,0,1,0];
export const NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
export const isBlack=m=>!!B[m%12];
export const whiteIndex=m=>7*(Math.floor(m/12)-5)+W[m%12];
export const keyX=m=>isBlack(m)?(whiteIndex(m)+1)*KW:(whiteIndex(m)+.5)*KW;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};

// ---- fingering: dynamic programming over comfortable spans (semitones, right hand) ----
const SP={'12':[-5,-3,1,5,8,10],'13':[-4,-2,3,7,9,11],'14':[-3,-1,5,8,10,12],'15':[-1,1,7,12,13,15],'23':[1,1,1,2,3,5],'24':[1,1,3,4,5,7],'25':[2,2,5,6,8,10],'34':[1,1,1,2,2,4],'35':[1,1,3,4,5,7],'45':[1,1,1,2,3,5]};
function span(a,b,d,gap=0,chord=false){ const move=7+Math.abs(d)*.35+(gap<.1&&a!==b?6:0); if(a===b)return d===0?0:(gap>.15?move-2:move+6); if(a>b){[a,b]=[b,a];d=-d} const [p0,c0,r0,r1,c1,p1]=SP[''+a+b]; let c=0; if(d<r0)c+=r0-d; if(d>r1)c+=d-r1; if(d<c0)c+=2*(c0-d); if(d>c1)c+=2*(d-c1); if(d<p0)c+=10*(p0-d); if(d>p1)c+=10*(d-p1); if(d<=0)c+=(a===1?1.2:6); return chord?c:Math.min(c,move)}
const events=notes=>{const ev=[]; for(const n of notes){const l=ev[ev.length-1]; l&&n.on-l[0].on<.035?l.push(n):ev.push([n])} return ev};
export function finger(notes,mir,reach){ const ev=events(notes); const id=e=>e?e.map(n=>n.m).sort().join('.'):'-', key=i=>id(ev[i-1])+'|'+id(ev[i])+'|'+id(ev[i+1]);
  pass(ev,mir,null,reach); const by={}; ev.forEach((e,i)=>{(by[key(i)]??=[]).push(e.map(n=>n.m+':'+n.f).join(','))}); const hint=ev.map((e,i)=>{const L=by[key(i)]; if(L.length<2)return null; const c={}; L.forEach((f,j)=>c[f]=(c[f]||0)+1+j*1e-4); return Object.fromEntries(Object.entries(c).sort((a,b)=>b[1]-a[1])[0][0].split(',').map(x=>x.split(':').map(Number)))});
  pass(ev,mir,hint,reach); return notes }
const TIGHT=3; // the inner hands of two players turn their little fingers to each other, which keeps the palms apart
const COMB=(()=>{const c=(k,s=1)=>k?[...Array(6-s).keys()].flatMap(i=>c(k-1,s+i+1).map(r=>[s+i,...r])):[[]]; return [0,1,2,3,4,5].map(k=>c(k))})();
// habits of the hand that reach alone does not know: wide chords belong to thumb and little finger, neighbours do not split far
const OPEN={12:8,13:10,14:12,15:17,23:4,24:6,25:8,34:3,35:6,45:4};
function shape(f,p,nn){ const s=p[p.length-1]-p[0], a=f[0], z=f[f.length-1]; let c=0; if(s>=8&&a!==1)c+=8+(s-8)*5; if(s>=12&&z<5)c+=isBlack(nn[p.length-1].m)?2.5:7; if(s>=7&&a===1&&isBlack(nn[0].m))c-=2; for(let j=1;j<f.length;j++)c+=Math.max(0,p[j]-p[j-1]-OPEN[f[j-1]*10+f[j]])*4; return c }
function pass(ev,mir,hint,reach){ const sorted=ev.map(e=>[...e].sort((a,b)=>mir?b.m-a.m:a.m-b.m)); let prev=null; const back=[];
  sorted.forEach((e,i)=>{const nn=e.slice(0,5),p=nn.map(n=>mir?-n.m:n.m); let st=COMB[p.length]; const fixed=st.filter(f=>f.every((x,j)=>!nn[j].fx||nn[j].fx===x)); if(fixed.length)st=fixed; const pe=i?ev[i-1]:null, gap=i?e[0].on-Math.max(...pe.map(n=>n.off)):9, rel=clamp(1-(gap-.12)/.7,.05,1), q=i?sorted[i-1].slice(0,5).map(n=>mir?-n.m:n.m):null, H=hint?.[i];
    const cur=st.map(f=>{let c=0; for(let j=0;j<f.length;j++){const x=f[j],blk=isBlack(nn[j].m); c+=[0,0,0,.25,.35][x-1]+(blk&&x===1?2.5:0)+(blk&&x===5?1:0)+(H&&H[nn[j].m]&&H[nn[j].m]!==x?1.6:0)+(nn[j].tg?nn[j].tg*(5-x)*TIGHT:0); if(j&&!reach)c+=span(f[j-1],x,p[j]-p[j-1],0,true)*1.4} if(reach&&f.length>1){const r=reach.solve(f.map((x,j)=>({k:x-1,x:nn[j].x,b:nn[j].b,w:1}))); c+=Math.min(90,r.E*2.2)+shape(f,p,nn)}
      let best=0,bk=0; if(prev){best=1e9; for(let k=0;k<prev.length;k++){const s=prev[k]; let z=0; if(f.length>1&&f.length===s.f.length&&f.every((x,j)=>x===s.f[j])){const t=s.c+(p[0]===q[0]&&f.every((_,j)=>p[j]===q[j])?0:rel*Math.abs(p[0]-q[0])*.25+(e[0].on-pe[0].on<.17?14:0)); if(t<best){best=t;bk=k} continue} for(let j=0;j<f.length;j++)for(let l=0;l<s.f.length;l++)z+=span(s.f[l],f[j],p[j]-q[l],gap); const t=s.c+rel*z/(f.length*s.f.length); if(t<best){best=t;bk=k}}} return{f,c:c+best,b:bk}}); back.push(cur); prev=cur});
  let k=prev.reduce((a,s,i)=>s.c<prev[a].c?i:a,0); for(let i=ev.length-1;i>=0;i--){const s=back[i][k]; sorted[i].forEach((n,j)=>n.f=j<s.f.length?s.f[j]:0); k=s.b} }

// minimise sum w(x-c)^2 + lam*(second difference)^2 : smooth, look-ahead hand path
function smooth(c,w,lam){const n=c.length,A=new Float64Array(n),B1=new Float64Array(n),C=new Float64Array(n),r=new Float64Array(n); for(let i=0;i<n;i++){A[i]=w[i];r[i]=w[i]*c[i]} for(let i=1;i<n-1;i++){A[i-1]+=lam;A[i]+=4*lam;A[i+1]+=lam;B1[i-1]-=2*lam;B1[i]-=2*lam;C[i-1]+=lam}
  const D=new Float64Array(n),E=new Float64Array(n),F=new Float64Array(n),z=new Float64Array(n); for(let i=0;i<n;i++){D[i]=A[i]-(i>0?E[i-1]**2*D[i-1]:0)-(i>1?F[i-2]**2*D[i-2]:0); E[i]=(B1[i]-(i>0?E[i-1]*F[i-1]*D[i-1]:0))/D[i]; F[i]=C[i]/D[i]; z[i]=r[i]-(i>0?E[i-1]*z[i-1]:0)-(i>1?F[i-2]*z[i-2]:0)}
  const x=new Float64Array(n); for(let i=n-1;i>=0;i--)x[i]=z[i]/D[i]-(i<n-1?E[i]*x[i+1]:0)-(i<n-2?F[i]*x[i+2]:0); return x}

const REL=[[-.037,-.122],[-.019,-.160],[.002,-.160],[.024,-.156],[.045,-.138]]; // relaxed fingertip x,z relative to wrist
const FPS=120; const yawAt=x=>-.05+Math.atan2(.13-.55*x,.36)*.62; const wristFor=(x,f)=>{let w=x; for(let i=0;i<4;i++){const y=yawAt(w); w=x-REL[f][0]*Math.cos(y)-REL[f][1]*Math.sin(y)} return w};
// ---- where must the wrist be so that these fingers reach these keys? ----
// Uses the real joint positions, finger lengths and side-to-side limits of the hand, right-hand coordinates.
export const SIDE=[1.25,.56,.40,.50,.80]; // how far each finger opens from its own direction, radians
export class Reach{
  constructor(hand){ const b=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.06,0,-.03,'YXZ')).multiply(hand.B), w=hand.P[hand.wr].clone().applyMatrix4(b); this.o=hand.C.map(c=>hand.P[c[0]].clone().applyMatrix4(b).sub(w).multiplyScalar(SIZE)); this.max=hand.max; this.dir=hand.C.map((c,k)=>{const X=hand.X[c[0]].clone().transformDirection(b),f=new THREE.Vector3().crossVectors(X,new THREE.Vector3(0,1,0)); if(f.z>0)f.negate(); return k?Math.atan2(f.x,-f.z):-.62}); this.memo=new Map() }
  // t: [{k finger 0..4, x, b black, w weight}]
  cost(t,wx,wz,ya,y0,full){ const c=Math.cos(ya),s=Math.sin(ya); let E=.55*((ya-y0)/.22)**2+.25*((wz-.254)/.016)**2, worst=0; for(const q of t){const o=this.o[q.k], bx=wx+o.x*c+o.z*s, bz=wz-o.x*s+o.z*c, dy=(q.b?.0125:-.002)+.0076-(.031+o.y), R=Math.sqrt(Math.max(1e-6,this.max[q.k]**2-dy*dy)), dx=q.x-bx; const lo=q.b?.050:(q.k?.090:.112), hi=q.b?(q.k?.084:.086):(q.k?.142:.144); const want=bz-Math.sqrt(Math.max(0,(.90*R)**2-dx*dx)); const z=Math.min(hi,Math.max(lo,want)), r=Math.hypot(dx,z-bz), a=Math.atan2(dx,bz-z)-this.dir[q.k]+ya, L=SIDE[q.k]; const v1=Math.max(0,r-.985*R), v2=Math.max(0,Math.abs(a)-L)*r, v3=Math.max(0,(q.k?.34:.42)*R-r), v=v1+v2+v3*.7; worst=Math.max(worst,(v1+v2)*(q.w>=1?1:0)); E+=q.w*((v/.0035)**2+.22*(a/L)**2+(q.b||z>.1?0:((.1-z)/.012)**2*.25)) } return full?{E,worst}:E }
  solve(t){ let mn=1e9,mx=-1e9,sx=0,sw=0; for(const q of t){if(q.w>=1){mn=Math.min(mn,q.x);mx=Math.max(mx,q.x)} const w=q.x-[-.075,-.012,.006,.026,.052][q.k]; sx+=w*q.w;sw+=q.w} const x0=sx/sw, y0=yawAt(x0);
    const key=t.map(q=>q.k+(q.b?'b':'w')+Math.round((q.x-mn)*2e3)+(q.w>=1?'':'~')).join()+'|'+Math.round(y0*12); const hit=this.memo.get(key); if(hit)return{x:hit.x+mn,z:hit.z,yaw:hit.yaw,E:hit.E,worst:hit.worst};
    // Nelder-Mead on wrist x, z and turn
    const f=p=>this.cost(t,p[0],p[1],p[2],y0); const wide=ss(.10,.17,mx-mn); let P=[[x0,.252-.018*wide,y0],[x0+.02,.252-.018*wide,y0],[x0,.232-.012*wide,y0],[x0,.25-.018*wide,y0+.16]].map(p=>[...p,f(p)]); for(let it=0;it<70;it++){P.sort((a,b)=>a[3]-b[3]); if(P[3][3]-P[0][3]<1e-4)break; const c=[0,1,2].map(i=>(P[0][i]+P[1][i]+P[2][i])/3), mk=u=>{const p=c.map((v,i)=>v+u*(P[3][i]-v));p.push(f(p));return p}; const r=mk(-1); if(r[3]<P[0][3]){const e=mk(-2);P[3]=e[3]<r[3]?e:r} else if(r[3]<P[2][3])P[3]=r; else{const k=mk(r[3]<P[3][3]?-.5:.5); if(k[3]<Math.min(r[3],P[3][3]))P[3]=k; else for(let i=1;i<4;i++){for(let j=0;j<3;j++)P[i][j]=(P[i][j]+P[0][j])/2; P[i][3]=f(P[i])}}}
    P.sort((a,b)=>a[3]-b[3]); const b=P[0], q=this.cost(t,b[0],b[1],b[2],y0,true), o={x:b[0]-mn,z:b[1],yaw:b[2],E:q.E,worst:q.worst}; this.memo.set(key,o); return{...o,x:b[0]} }
}

// notes: {m,on,off,vel,hand,fx?} in song time. lead/total in seconds of the finished film.
// Two players sit side by side: each has their own centre, whole octaves apart, and their own pair of hands.
export function seats(notes){ if(!notes.some(n=>n.pl))return [['R',1,0],['L',-1,0]]; const at=p=>{const l=notes.filter(n=>n.pl===p); return l.length?l.reduce((a,n)=>a+keyX(n.m),0)/l.length/(7*KW):p===1?2:-1.5}; const a=at(1),b=at(2),half=Math.max(1.5,(a-b)/2),mid=(a+b)/2; let hi=Math.round(mid+half),lo=Math.round(mid-half); if(hi-lo<3)hi=lo+3; const O=7*KW; return [['R',1,hi*O],['L',-1,hi*O],['R2',1,lo*O],['L2',-1,lo*O]] }
export const worldX=(p,i)=>p.c+p.s*p.X[i];
export function plan(notes,lead,total,hand){ const N=Math.ceil(total*FPS)+1, out={}, k=(FPS/60)**4, reach=hand?(hand.reach??=new Reach(hand)):null;
  for(const [h,s,c] of seats(notes)){ const ns=notes.filter(n=>who(n)===h).map(n=>({m:n.m,vel:n.vel,fx:n.fx,src:n,on:n.on+lead,off:n.off+lead,x:s*(keyX(n.m)-c),b:isBlack(n.m)})).sort((a,b)=>a.on-b.on||a.m-b.m); if(!ns.length)continue; if(h==='L'||h==='R2')facing(ns,notes.filter(n=>who(n)===(h==='L'?'R2':'L')),lead); finger(ns,s<0,reach); ns.forEach(n=>n.src.f=n.f); const mx=ns.reduce((a,n)=>Math.max(a,n.off-n.on),0);
    // groups struck together, and when each finger really leaves its key
    const G=[]; ns.forEach(n=>{const g=G[G.length-1]; g&&n.on-g.t<.035?g.n.push(n):G.push({t:n.on,n:[n]})}); const lastBy={}; ns.forEach(n=>{n.rel=n.off; n.pv=null});
    G.forEach((g,i)=>{ const q=G[i+1], mid=a=>a.reduce((v,n)=>v+n.x,0)/a.length; for(const n of g.n){ const d=n.off-n.on; if(!n.src.ped){ if(q&&n.off>q.t-.12){const far=Math.abs(mid(q.n)-n.x); if(far>.06)n.rel=Math.min(n.rel,Math.max(n.on+.5*(q.t-g.t),q.t-.05-1.1*far))} continue } // long notes: the key is let go, the pedal keeps the sound
        if(d>.7)n.rel=n.on+(g.n.length>1?.7*.80+(d-.7)*.60:.7*.86+(d-.7)*.68); if(!q)continue; const I=q.t-g.t, near=Math.min(...q.n.map(o=>Math.abs(o.x-n.x))), far=Math.abs(mid(q.n)-mid(g.n)), again=q.n.some(o=>o.m===n.m);
        if(n.off>q.t+.06){ if(near>.15)n.rel=Math.min(n.rel,Math.max(n.on+.5*I,q.t-.10-.9*far)); continue }
        if(g.n.length>1||q.n.length>1||far>.06||again){const T=(again?.13:.09)+1.25*far; n.rel=Math.min(n.rel,Math.max(n.on+Math.min(.115,.62*I),n.on+.46*I,q.t-T))} } });
    G.forEach((g,i)=>{ for(const n of g.n)if(n.f){const p=lastBy[n.f]; n.pv=p||null; if(p&&p.rel>n.on-.05)p.rel=Math.max(p.on+.04,n.on-.05)}
      // keep holding only what the hand can still reach together with the new notes
      g.n.forEach(n=>{n.w=1}); let held=[]; for(let j=i-1;j>=0&&j>i-14;j--)for(const o of G[j].n)if(o.f&&o.rel>g.t+.03&&!g.n.some(q=>q.f===o.f)&&!held.some(q=>q.f===o.f))held.push(o); const T=l=>l.filter(n=>n.f).map(n=>({k:n.f-1,x:n.x,b:n.b,w:1})); let r=reach.solve(T([...g.n,...held])); if(held.length){const alone=reach.solve(T(g.n)); while(held.length&&(r.worst>.004||crossed([...g.n,...held]))&&r.worst>alone.worst+.001||held.length&&crossed([...g.n,...held])){held.sort((a,b)=>dist(b,g.n)-dist(a,g.n)); const o=held.shift(); o.rel=Math.max(o.on+.04,g.t-.05); r=held.length?reach.solve(T([...g.n,...held])):alone}}
      g.held=held; for(const n of g.n)if(n.f)lastBy[n.f]=n });
    // wrist for each group; single notes also look at their neighbours so the hand stays put in a passage
    G.forEach((g,i)=>{ const own=[...g.n,...g.held].filter(n=>n.f), t=own.map(n=>({k:n.f-1,x:n.x,b:n.b,w:own.length===1?3:1})); const used=new Set(own.map(n=>n.f)); if(own.length<3)for(const d of [1,-1,2,-2,3,-3]){const q=G[i+d]; if(!q||Math.abs(q.t-g.t)>.42)continue; for(const n of q.n)if(n.f&&!used.has(n.f)&&own.every(o=>(n.x-o.x)*(n.f-o.f)>0||o.f===1&&Math.abs(n.x-o.x)<.03)){used.add(n.f); t.push({k:n.f-1,x:n.x,b:n.b,w:.35/Math.abs(d)})}} t.sort((a,b)=>a.k-b.k); if(t.length)g.p=reach.solve(t); while(t.length>own.length&&g.p.worst>.004){let j=-1; t.forEach((q,z)=>{if(q.w<1&&(j<0||Math.abs(q.x-own[0]?.x)>Math.abs(t[j].x-own[0]?.x)))j=z}); if(j<0)break; t.splice(j,1); g.p=reach.solve(t)} g.big=own.length>1 });
    const F64=v=>new Float64Array(N).fill(v), cx=F64(0),wx=F64(1e-5),cz=F64(.254),wz=F64(.02),ca=F64(0),wa=F64(.02),cy=F64(.031),wy=F64(.05),acc=F64(0); let last=null,first=null;
    G.forEach((g,i)=>{ if(!g.p)return; const nx=G[i+1]?G[i+1].t:1e9, end=Math.max(g.t+.05,Math.min(nx-.05,Math.max(...g.n.map(n=>n.rel))-.02)), a=Math.max(0,Math.floor((g.t-.035)*FPS)), b=Math.min(N-1,Math.ceil(end*FPS)); for(let q=a;q<=b;q++){const near=q/FPS<g.t+.06; const w=(g.big?2.2:1)*(near?1.6:1); if(acc[q]&&!near)continue; cx[q]=g.p.x;cz[q]=g.p.z;ca[q]=g.p.yaw;wx[q]=wz[q]=wa[q]=w;wy[q]=1;acc[q]=1;last=q;first??=q} });
    ns.forEach(n=>n.src.rel=n.rel-lead); if(first===null)continue; let nx=last; const dn=new Float64Array(N); for(let i=N-1;i>=0;i--){if(acc[i])nx=i; dn[i]=nx} let pv=first; for(let i=0;i<N;i++){if(acc[i]){pv=i;continue} cx[i]=cx[dn[i]]; ca[i]=ca[dn[i]]; cz[i]=cz[dn[i]]; const g=Math.min(Math.abs(dn[i]-i),Math.abs(i-pv))/FPS; cy[i]=.031+.030*ss(.02,.30,g); wy[i]=.5}
    let X,Z,A; for(let it=0;it<7;it++){ X=smooth(cx,wx,22*k); Z=smooth(cz,wz,40*k); A=smooth(ca,wa,60*k); let late=0; for(const g of G){ if(!g.p)continue; const i0=Math.max(0,Math.floor((g.t-.004)*FPS)), i=Math.min(N-1,i0); const ex=Math.abs(X[i]-g.p.x)/.005, ez=Math.abs(Z[i]-g.p.z)/.008, ea=Math.abs(A[i]-g.p.yaw)/.09; if(Math.max(ex,ez,ea)<1)continue; late++; for(let q=Math.max(0,i-1);q<=Math.min(N-1,i+3);q++){cx[q]=g.p.x;cz[q]=g.p.z;ca[q]=g.p.yaw; if(ex>1)wx[q]=Math.max(wx[q],1)*Math.min(6,1+ex); if(ez>1)wz[q]=Math.max(wz[q],1)*Math.min(6,1+ez); if(ea>1)wa[q]=Math.max(wa[q],1)*Math.min(6,1+ea)} } if(!late)break }
    // a key goes up when its finger really leaves, never later
    for(const g of G)if(g.p)for(const n of g.n)if(n.f){const tol=g.n.length===1?.016:g.n.length===2?.010:.007; for(let i=Math.ceil((n.on+.03)*FPS);i<Math.min(N,n.rel*FPS);i++)if(Math.hypot(X[i]-g.p.x,(A[i]-g.p.yaw)*.10)>tol){n.rel=Math.max(n.on+.05,i/FPS);break} n.src.rel=n.rel-lead}
    out[h]={ns,s,c,near:notes[0]?.pl&&(h==='L'||h==='R2'),mx,G,X,Z,A,busy:acc,Y:smooth(cy,wy,70*k)} }
  if(out.R2||out.L2)yield_(out,N);
  // hands that share a place: the higher one goes over and further in, the lower one under and further out
  for(const [h,l,up,dz] of [['R','L',.020,0],['R2','L2',.020,0],['L','R2',.030,.014]]){ const R=out[h],L=out[l]; if(!R||!L)continue; const a=new Float64Array(N); for(let i=0;i<N;i++)a[i]=1-ss(.055,dz?.100:.115,worldX(R,i)-worldX(L,i)); for(let q=0;q<2;q++){for(let i=1;i<N;i++)a[i]=Math.max(a[i],a[i-1]-1/(FPS*.35)); for(let i=N-2;i>=0;i--)a[i]=Math.max(a[i],a[i+1]-1/(FPS*.35))} for(let i=0;i<N;i++){R.Y[i]+=up*a[i]; L.Y[i]-=.003*a[i]; if(dz){R.Z[i]-=dz*a[i];L.Z[i]+=dz*a[i]}}}
  return out }
function facing(ns,other,lead){ if(!other.length||!other[0].pl)return; let j=0; for(const n of ns){ while(j<other.length&&other[j].on+lead<n.on-.45)j++; let g=9; for(let k=j;k<other.length&&other[k].on+lead<=n.on+.45;k++)g=Math.min(g,Math.abs(keyX(other[k].m)-keyX(n.m))); n.tg=clamp((.13-g)/.09,0,1) } }
// Two players share one keyboard: a hand with nothing to play makes room for the one that does.
function yield_(out,N){ const ROOM=.098, order=['L2','R2','L','R'].filter(h=>out[h]), ramp=(a,sec)=>{const k=1/(FPS*sec); for(let i=1;i<N;i++)a[i]=Math.max(a[i],a[i-1]-k); for(let i=N-2;i>=0;i--)a[i]=Math.max(a[i],a[i+1]-k); return a};
  const busy=Object.fromEntries(order.map(h=>[h,ramp(Float64Array.from(out[h].busy,v=>v?1:0),.30)])); // 1 while it plays, easing off over a moment before and after
  for(let round=0;round<3;round++)for(let q=1;q<order.length;q++){ const l=order[q-1],h=order[q],L=out[l],R=out[h], sl=new Float64Array(N),sh=new Float64Array(N); for(let i=0;i<N;i++){const lack=Math.max(0,ROOM-(worldX(R,i)-worldX(L,i))); if(!lack)continue; const fl=1-busy[l][i],fh=1-busy[h][i],t=fl+fh; if(t<=0)continue; const k=lack*Math.min(1,t)/t; sl[i]=k*fl; sh[i]=k*fh}
    for(const [o,v,d] of [[L,sl,-1],[R,sh,1]]){ const w=glide(v,N); for(let i=0;i<N;i++)o.X[i]+=o.s*d*w[i]; for(let i=0;i<N;i++)o.Z[i]+=.25*w[i] } } }
const glide=(v,N)=>{let a=v; const r=Math.round(FPS*.07); for(let p=0;p<2;p++){const o=new Float64Array(N); let s=0; for(let j=-r;j<=r;j++)s+=a[clamp(j,0,N-1)]; for(let i=0;i<N;i++){o[i]=s/(2*r+1); s+=a[Math.min(N-1,i+r+1)]-a[Math.max(0,i-r)]} a=o} return a};
const crossed=l=>{const a=l.filter(n=>n.f).sort((x,y)=>x.x-y.x); for(let i=1;i<a.length;i++)if(a[i].f<=a[i-1].f)return true; return false}, dist=(o,g)=>Math.min(...g.map(n=>Math.abs(n.x-o.x)));

// notes that can matter at time t
export function windowOf(ns,mx,t0,t1){ let lo=0,hi=ns.length; const s=t0-mx; while(lo<hi){const m=(lo+hi)>>1; ns[m].on<s?lo=m+1:hi=m} const o=[]; for(let i=lo;i<ns.length&&ns[i].on<=t1;i++)if(ns[i].off>=t0)o.push(ns[i]); return o }

export const SIZE=1.08;
const V=THREE.Vector3,Q=THREE.Quaternion,M4=THREE.Matrix4;
export function keyPress(notes,m,t,full){let p=0; for(const n of notes)if(n.m===m){const a=.050-.022*(n.vel/127); const o=full?n.off:Math.min(n.rel??n.off,n.off); p=Math.max(p,ss(n.on-a,n.on+.004,t)*(1-ss(o-.03,o+.018,t)))} return p}
export class Hand{
  constructor(data){ this.names=data.names; this.rest=data.rest.map(a=>new M4().fromArray(a)); this.P=this.rest.map(m=>new V().setFromMatrixPosition(m)); const ix=n=>data.names.indexOf(n); this.wr=ix('wrist'); this.C=[['thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip'],...['index','middle','ring','pinky'].map(f=>['phalanx-proximal','phalanx-intermediate','phalanx-distal','tip'].map(k=>f+'-finger-'+k))].map(c=>c.map(ix)); this.meta=['index','middle','ring','pinky'].map(f=>ix(f+'-finger-metacarpal'));
    this.R=this.rest.map(m=>new M4().extractRotation(m)); this.X=this.R.map(m=>new V().setFromMatrixColumn(m,0)); this.B=new M4().set(0,0,1,0, 1,0,0,0, 0,1,0,0, 0,0,0,1); this.D=this.rest.map(()=>new M4()); this.max=this.C.map((c,k)=>{const th=k===0?-.35:.02; const a1=k===0?.45*th:th,a2=k===0?.9*th:.62*th+.03; const m1=this.rotAbout(this.P[c[1]],this.X[c[1]],-a1),m2=m1.clone().multiply(this.rotAbout(this.P[c[2]],this.X[c[2]],-a2)); return this.P[c[3]].clone().applyMatrix4(m2).distanceTo(this.P[c[0]])*SIZE}) }
  rotAbout(p,axis,a){return new M4().makeTranslation(p.x,p.y,p.z).multiply(new M4().makeRotationAxis(axis,a)).multiply(new M4().makeTranslation(-p.x,-p.y,-p.z))}
  // plan entry, time -> delta matrices (rest space -> right-hand canonical world), one per joint
  pose(pl,notes,t,bone=false){ const {X,Y,Z,A:TW}=pl, ns=windowOf(pl.ns,Math.min(pl.mx,30),t-.6,t+.5), i=clamp(t*FPS,0,X.length-1.001), a=Math.floor(i), f=i-a, L=A=>A[a]*(1-f)+A[a+1]*f; let dip=0; const press=[0,0,0,0,0]; for(const n of ns){dip+=(n.vel/127)*.0065/(1+.35*ns.filter(q=>Math.abs(q.on-n.on)<.035).length-.35)*ss(n.on-.09,n.on,t)*(1-ss(n.on+.02,n.on+.22,t)); }
    const w=new V(L(X),L(Y)-dip+.0012*Math.sin(t*1.7),L(Z)); const elbow=pl.near?.05+.28*w.x:.13+.45*w.x; /* the inner elbows of two players stay close to their own body */ const yaw=L(TW); const roll=-.03; const vx=(X[Math.min(X.length-1,a+6)]-X[Math.max(0,a-6)])/(12/FPS);
    const base=new M4().makeRotationFromEuler(new THREE.Euler(.06+.5*(w.y-.034),yaw,roll-clamp(vx,-1,1)*.10,'YXZ')).multiply(this.B).scale(new V(SIZE,SIZE,SIZE)); const o=this.P[this.wr].clone().applyMatrix4(base); base.setPosition(w.x-o.x,w.y-o.y,w.z-o.z); const inv=base.clone().invert(); const D=this.D; for(let j=0;j<D.length;j++)D[j].copy(base); this.base=base; this.w=w; this.dir=new V(elbow+.02-w.x,-.01-w.y*.3,.36).normalize(); { // the elbow gives way before the wrist bends further than a wrist can
      const ax=new V(0,1,0).transformDirection(base),th=ax.angleTo(this.dir); this.axis=ax.clone(); if(th>1e-3){const q=new THREE.Quaternion().setFromUnitVectors(ax,this.dir); this.dir=ax.applyQuaternion(new THREE.Quaternion().slerp(q,.62*Math.tanh(th/.62)/th)).normalize()} } this.tip=[]; this.err=[];
    const off=(bone?.0042:.0076)*SIZE; for(const n of ns)if(n.f)press[n.f-1]=Math.max(press[n.f-1],ss(n.on-.06,n.on,t)*(1-ss(n.rel,n.rel+.1,t)))
    for(let k=0;k<5;k++){ const c=this.C[k]; const bw=this.P[c[0]].clone().applyMatrix4(base); const depth=(x,bl)=>{const dy=(bl?.0125:-.002)+.0076-bw.y, R=Math.sqrt(Math.max(1e-6,this.max[k]**2-dy*dy)), dx=x-bw.x; const lo=bl?.050:(k?.090:.112),hi=bl?(k?.084:.086):(k?.142:.144); return clamp(bw.z-Math.sqrt(Math.max(0,(.90*R)**2-dx*dx)),lo,hi)}; const rx=w.x+REL[k][0]*Math.cos(yaw)+REL[k][1]*Math.sin(yaw), rz=w.z+REL[k][1]*Math.cos(yaw)-REL[k][0]*Math.sin(yaw); let tx=rx,tz=rz,ty=0,hov=[.009,.013,.0115,.0125,.0155][k]+.0025*Math.sin(t*1.3+k*2.1); hov-=.0035*Math.max(press[k-1]||0,press[k+1]||0); let act=0, yk=0;
      const s=pl.s, surf=(x,z)=>{const wi=x*s/KW; const b=Math.round(wi); const pc=((b-1)%7+7)%7; if(![0,1,3,4,5].includes(pc))return 0; const dx=Math.abs(wi-b)*KW; return .0125*(1-ss(.0055,.012,dx))*(1-ss(.092,.104,z))};
      let zw=1; for(const n of ns)if(n.f===k+1&&t>n.on-.4&&t<n.rel+.3){ const pv=n.pv; const lead=clamp(n.on-(pv?pv.rel:-9)+.02,.07,.26); const go=pv?Math.min(n.on-.045,Math.max(n.on-lead,pv.on+.05)):n.on-lead; const al=ss(go,n.on-.022,t)*(1-ss(n.rel+.02,n.rel+.20,t)); if(al<=0)continue;
          const tzn=depth(n.x,n.b); const kp=keyPress(ns,n.m,t); const top=n.b?.0125-kp*.0085:-kp*PRESS*tzn; const strike=ss(n.on-.075,n.on-.030,t); const up=ss(n.rel+.015,n.rel+.11,t); const lift=(.0115+.008*ss(.12,.4,n.on-(pv?pv.rel:-9)))*(1-strike)*ss(n.on-lead,n.on-.08,t)+.004*(1-strike); const y=top+off+lift+up*.018;
          tx+=(n.x-tx)*al; tz+=(tzn-tz)*al; yk=yk*(1-al)+y*al; act=act+(1-act)*al; }
      const yr=surf(tx,tz)+off+hov; ty=yr*(1-act)+yk*act; const T=new V(tx,ty,tz).applyMatrix4(inv); const p0=this.P[c[0]];
      // distance base->tip depends only on the curl angle: solve it by bisection
      const curl=th=>{const a1=k===0?.45*th:th, a2=k===0?.9*th:.62*th+.03; const m1=this.rotAbout(this.P[c[1]],this.X[c[1]],-a1), m2=m1.clone().multiply(this.rotAbout(this.P[c[2]],this.X[c[2]],-a2)); return [m1,m2,this.P[c[3]].clone().applyMatrix4(m2)]};
      const dd=T.distanceTo(p0); let lo=k===0?-.35:.02,hi=k===0?1.35:1.95; for(let q=0;q<16;q++){const m=(lo+hi)/2; curl(m)[2].distanceTo(p0)>dd?lo=m:hi=m} const [m1,m2,tp]=curl((lo+hi)/2);
      const Rl=this.R[c[0]].clone().invert(); const v=tp.sub(p0).applyMatrix4(Rl), g=T.clone().sub(p0).applyMatrix4(Rl).setLength(v.length()); // local frame: x=flex axis, y=back of hand
      const r=Math.hypot(v.y,v.z); const fl=Math.asin(clamp(g.y/r,-1,1))-Math.atan2(v.y,-v.z); const v2=v.clone().applyAxisAngle(new V(1,0,0),fl); let ab=Math.atan2(g.x,g.z)-Math.atan2(v2.x,v2.z); while(ab>Math.PI)ab-=2*Math.PI; while(ab<-Math.PI)ab+=2*Math.PI; if(k>0){const lm=[0,.40+.26*act,.40+.07*act,.40+.20*act,.52+.42*act][k]; ab=lm*Math.tanh(ab/lm*(1+.33*Math.min(1,(ab/lm)**2)))}
      const RR=this.R[c[0]].clone().multiply(new M4().makeRotationY(ab)).multiply(new M4().makeRotationX(fl)).multiply(Rl); const J=new M4().makeTranslation(p0.x,p0.y,p0.z).multiply(RR).multiply(new M4().makeTranslation(-p0.x,-p0.y,-p0.z)); const b0=base.clone().multiply(J);
      D[c[0]].copy(b0); D[c[1]].copy(b0).multiply(m1); D[c[2]].copy(b0).multiply(m2); D[c[3]].copy(D[c[2]]); const got=this.P[c[3]].clone().applyMatrix4(D[c[3]]); this.tip.push(got); this.err.push(got.distanceTo(new V(tx,ty,tz))); }
    return D }
}
