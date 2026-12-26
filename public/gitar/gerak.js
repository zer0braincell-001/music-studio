// Both hands in motion. A stand of the left hand is where the wrist is and where every fingertip wants to be; between two stands the fingers lift, travel and come down, and a finger that both chords share stays down.
import * as THREE from 'three';
import {finger,frame} from '../biola/tangan.js';
import {CHORD,tekan} from './chord.js';
import {chordHand,strumHand} from './tangan.js';
const V=THREE.Vector3,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const vs=a=>Array.from({length:a.length/3},(_,i)=>new V(a[i*3],a[i*3+1],a[i*3+2]));
export const kemas=s=>[s.w,s.f,s.p,...s.T.map(t=>t.at??t)].flatMap(v=>v.toArray().map(x=>+x.toFixed(5)));
// solved beforehand by alat/gitar-chord.mjs and kept in pose.json: k for the chords, r for the strumming hand at three places
export class Tangan{
  constructor(h,r,pose={}){ this.h=h; this.r=r; this.pose=pose; this.memo={} }
  // n: how many fingers are down, in their order; the others wait above their place
  posisi(k,n=9){ return this.memo[k+n]??=(()=>{ const c=CHORD[k],D=tekan(c).sort((a,b)=>a.f-b.f),[w,f,p,...T]=vs(this.pose.k?.[k]??kemas(chordHand(this.h,tekan(c)))),t=[null,null,null,null,null]; D.forEach((d,i)=>{ if(i<n)t[d.f]={s:d.s,fret:d.fret}; else T[d.f].add(new V(.006,.017,0)) }); return {k,w,f,p,T,t} })() }
  antara(a,b,u){ if(u<=0)return a; if(u>=1)return b; const e=ss(.06,.94,u),up=Math.sin(Math.PI*clamp(u,0,1)),T=a.T.map((p,f)=>{ const q=b.T[f],x=a.t[f],y=b.t[f]; if(!f)return p.clone().lerp(q,e); if(x&&y&&x.s===y.s&&x.fret===y.fret)return p.clone().lerp(q,e); const d=(f-2.5)*.02,m=ss(.12+d,.86+d,u),o=p.clone().lerp(q,m); o.y+=(x||y?.016:.004)*Math.sin(Math.PI*clamp((u-d*.5)*1.02,0,1))**.8; return o });
    const w=a.w.clone().lerp(b.w,e); w.x+=.003*up; w.y+=.003*up; const t=[null,1,2,3,4].map(f=>{if(!f)return null; const x=a.t[f],y=b.t[f]; return x&&y&&x.s===y.s&&x.fret===y.fret?y:u<.10?x:u>.93?y:null}); return {k:b.k,w,f:a.f.clone().lerp(b.f,e).normalize(),p:a.p.clone().lerp(b.p,e).normalize(),T,t} }
  // the joints that go with a stand
  tubuh(s,left=true,h=this.h){ const w=s.w.clone(),base=frame(h,w,s.f,s.p,left),inv=base.clone().invert(); let F=s.T.map((t,k)=>finger(h,base,inv,k,t)); if(left)for(let i=0;i<4;i++){ const d=new V(); let n=.2; for(let f=1;f<5;f++)if(s.t[f]){n++;d.add(s.T[f]).sub(F[f].pts[3])} d.divideScalar(n); if(d.length()<1.5e-4)break; w.add(d); base.premultiply(new THREE.Matrix4().makeTranslation(d.x,d.y,d.z)); inv.copy(base).invert(); F=s.T.map((t,k)=>finger(h,base,inv,k,t)) } return {w,f:s.f,base,F} }
  // the strumming hand: q the string the pick is at (0 low E .. 5 high E, a little further on both sides), lift: off the strings
  petik(q,lift=0){ const R=this.kanan??=(this.pose.r??UJUNG.map(s=>kemas(strumHand(this.r,s)))).map(vs),[a,b,c]=UJUNG,L=[(q-b)*(q-c)/((a-b)*(a-c)),(q-a)*(q-c)/((b-a)*(b-c)),(q-a)*(q-b)/((c-a)*(c-b))],P=R[0].map((_,i)=>new V().addScaledVector(R[0][i],L[0]).addScaledVector(R[1][i],L[1]).addScaledVector(R[2][i],L[2])),[w,f,p,...T]=P; w.y+=lift; for(const t of T)t.y+=lift; const o=this.tubuh({w,f:f.normalize(),p:p.normalize(),T,t:[]},false,this.r); return {...o,q,lift} }
}
export const UJUNG=[-1.1,2.5,6.1];

// ---- the arm that never stops ---- Down on the beat, up in between, also when no string is meant to sound: then the pick passes in the air. e: position in eighths, l: seconds an eighth lasts.
const LEBAR=3.3, SISA=.75, REN=.032, tajam=l=>clamp(.86*l/(Math.PI*REN),1.6,9);
// how far from the middle string, in strings: quick through the strings, then the arm swings on a little
const jauh=(x,k)=>LEBAR*Math.tanh(k*x)/Math.tanh(k)+SISA*x;
export function ayun(e,l,kena){ const k=tajam(l),n=Math.round(e),d=e-n,x=Math.sin(Math.PI*e),q=2.5+jauh(x,k),c=kena(n); let lift=.0165; if(c&&c.jenis!=='-'){ lift=q>c.dari-.45?0:.010; if(Math.abs(d)>.3)lift=mix(lift,.004,ss(.3,.5,Math.abs(d))) } const nb=kena(n+(d>0?1:-1)),to=nb&&nb.jenis!=='-'?.004:.0165; if(Math.abs(d)>.32)lift=mix(lift,(lift+to)/2,ss(.32,.5,Math.abs(d))); return {q,lift:lift+.009*ss(2.7,4.05,Math.abs(q-2.5))} }
// when each string is met by that stroke, in seconds from the middle of it
export const saat=(s,l,turun)=>{const k=tajam(l); let a=-1,b=1; for(let i=0;i<30;i++){const m=(a+b)/2; if(2.5+jauh(m,k)<s)a=m; else b=m} return (turun?1:-1)*Math.asin(a)/Math.PI*l};
