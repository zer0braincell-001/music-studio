// Two hands for the guitar. Wrist and fingers are solved from the chord, as for the violin; nothing is placed by hand.
import * as THREE from 'three';
import {SIZE} from '../motion.js';
import {finger,frame,minimise,along,touch,elbow} from '../biola/tangan.js';
import {board,halfW,depth,pressed,openAt,fretZ,spotZ,SL,RAD} from './model.js';
const V=THREE.Vector3,Q=THREE.Quaternion,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),SIDE=[1.3,.42,.30,.34,.55];
export const PAD=.0068*SIZE, REBAH=.0062; // the middle of a fingertip above the board, and of a finger that lies flat
// The player sits behind the guitar (-y), chest against the back at z .5, neck raised about 15 degrees and its head turned 20 degrees forward. So the left arm comes from behind the neck and from the side of the body, never from below in the plane of the strings: from this shoulder no elbow can get there.
export const BAHU=new V(-.110,-.270,.270), RBAHU=new V(-.255,-.175,.625), LENGAN=[.29,.26], BAWAH=new V(.97,0,.26);
export const siku=w=>elbow(BAHU,w,...LENGAN,BAWAH);
const lim=(v,m)=>Math.max(0,Math.abs(v)-m)**2;
// how deep a point of a finger is inside the neck (negative: inside)
const neckGap=p=>{ const w=halfW(p.z),d=depth(p.z); if(p.y>-.006){const dx=Math.abs(p.x)-w,dy=p.y-board(clamp(p.x,-w,w)); return dx>0&&dy>0?Math.hypot(dx,dy):Math.max(dx,dy)} const ry=d-.006,r=Math.hypot(p.x/w,(p.y+.006)/ry); return (r-1)*Math.min(w,ry) };
function run(h,left,targets,w0,f0,p0,extra,free,starts,step=[.012,.012,.012,.25,.25,.25]){ const ev=x=>{const q=new Q().setFromEuler(new THREE.Euler(x[3],x[4],x[5])),f=f0.clone().normalize().applyQuaternion(q),p=p0.clone().normalize().applyQuaternion(q),w=new V(w0.x+x[0],w0.y+x[1],w0.z+x[2]),base=frame(h,w,f,p,left),inv=base.clone().invert(),T=targets(x.slice(6)); return {w,f,p,base,T,x,F:T.map((t,k)=>finger(h,base,inv,k,t.at))}};
  const cost=x=>{const s=ev(x); let E=.20*(x[3]**2+x[4]**2+x[5]**2)/.09+.05*(x[0]**2+x[1]**2+x[2]**2)/.0004; s.F.forEach((o,k)=>{const t=s.T[k]; E+=t.w*(o.err/.0016)**2; if(k){E+=.5*(o.ab/SIDE[k])**2+30*lim(o.ab,SIDE[k])+12*Math.max(0,-.30-o.flex)**2+12*Math.max(0,o.flex-1.45)**2+(t.cw??2)*(o.th-(t.curl??.95))**2; if(t.dir){const d=o.pts[3].clone().sub(o.pts[2]).normalize(); E+=(t.dw??2)*(1-d.dot(t.dir))}} else E+=.25*o.ab**2+(t.dir?(t.dw??2)*(1-o.pts[3].clone().sub(o.pts[2]).normalize().dot(t.dir)):0)}); return E+extra(s)};
  let best=null; const pad=[...step,...Array(free).fill(.22)]; for(const o of starts){let r={p:[...o,...Array(free).fill(0)]}; for(const [k,n] of [[1,700],[.45,600],[.25,500],[.12,400]])r=minimise(cost,r.p,pad.map(v=>v*k),n); if(!best||r.f<best.f)best=r} return {...ev(best.p),E:best.f} }

// how far a finger that lies flat is above (y) and beside (z) every string it has to cover
export const rebah=(pts,d,z)=>{ const o=[]; for(let s=d.s;s<=d.ke;s++){ const X=openAt(s,z).x; let q=null; for(let i=0;i<3;i++){const a=pts[i],b=pts[i+1]; if((a.x-X)*(b.x-X)<=0)q=a.clone().lerp(b,(X-a.x)/(b.x-a.x||1))} o.push(q?{s,y:q.y-board(X)-RAD[s]-.0004-REBAH,z:q.z-z}:{s,y:.02,z:.02}) } return o };

// down: [{s string 0..5, fret, f finger 1..4}]. Which place between two frets each finger takes is solved too: close to the fret, unless its neighbours need the room.
export function chordHand(h,down){ const by={}; down.forEach(d=>by[d.f]=d); const on=[1,2,3,4].filter(f=>by[f]),mean=down.reduce((a,d)=>a+spotZ(d.fret),0)/down.length,sx=down.reduce((a,d)=>a+openAt(d.s,.05).x,0)/down.length;
  const base=[0,1,2,3,4].map(f=>{const n=on.reduce((a,b)=>Math.abs(b-f)<Math.abs(a-f)?b:a,on[0]),q=by[n]; return q.fret+(f-n)*.8});
  const T=free=>{const o=[{at:new V(clamp(.002+sx*.3+.004*free[0],-.010,.012),-depth(mean)-PAD*.95,clamp(mean-.012+.014*free[1],.004,.2)),w:.8,dir:new V(-.45,.30,-.80).normalize(),dw:.6}]; const z={}; on.forEach((f,i)=>{z[f]=clamp(.70+.5*free[2+i],.30,.84)}); for(let f=1;f<5;f++){const d=by[f]; if(d&&d.ke!==undefined){const p=pressed(d.s,d.fret,z[f]); o[f]={at:p.add(new V(d.s?-.0025:-.0030,REBAH,0)),w:3.2,dir:new V(-1,-.04,0).normalize(),dw:8,curl:.10,cw:3,down:true,bar:d}} else if(d){const p=pressed(d.s,d.fret,z[f]); o[f]={at:p.add(new V(.0010,PAD,0)),w:3.2,dir:new V(-.30,-.95,.02).normalize(),dw:6,curl:1.0,down:true}} else {const fr=Math.max(.6,base[f]),zz=fretZ(fr-.3),x=clamp(sx+.006,-.004,.020); o[f]={at:new V(x+(f===4?.006:0),PAD+(f===4?.022:.017),zz),w:.05,curl:.85,dir:new V(-.45,-.88,.05).normalize(),dw:1.2}}} o.z=z; return o};
  const elbowDir=w=>siku(w).sub(w).normalize();
  const extra=s=>{let E=0; on.forEach((f,i)=>E+=.35*((s.T.z[f]-(s.T[f].bar?.82:.72))/.14)**2);
    s.F.forEach((o,k)=>{ along(o.pts,(p,u)=>{ if(k?u>2.45:u>2.5)return; const g=neckGap(p)-(s.T[k].bar?(u>.55?.0050:.0085):k?(u<.9?.0098:.0078):.0088); if(g<0)E+=(g/.0022)**2*.5;
        if(k&&s.T[k].down&&!s.T[k].bar&&Math.abs(p.x)<halfW(p.z)&&p.y>-.002){const up=.0066+.0022+.0005-p.y; if(up>0&&u<2.45)E+=(up/.0020)**2*.35} }) });
    // a barre: straight across, right behind the fret, down on every string it covers
    const B=s.T.find(t=>t.bar); if(B)for(const m of rebah(s.F[1].pts,B.bar,B.at.z))E+=((m.y)/.0011)**2*.45+(m.z/.0030)**2*.3;
    for(let a=1;a<4;a++)for(let b=a+1;b<5;b++){const c=touch(s.F[a].pts,s.F[b].pts,a,b); if(c&&c.g>.0006)E+=((c.g-.0006)/.0016)**2*.8}
    const e=elbowDir(s.w),bk=s.f.clone().negate(),an=Math.acos(clamp(bk.dot(e),-1,1)); E+=9*Math.max(0,an-.55)**2+.7*an**2;
    // the palm stays off the neck; the edge of the hand below the first finger is near it
    const m=s.F[1].pts[0]; E+=.25*((m.x-halfW(m.z)-.018)/.010)**2; const g=neckGap(s.w)-.020; if(g<0)E+=(g/.004)**2; return E};
  const S=[...down.some(d=>d.ke!==undefined)?[[-.006,.020,-.006,.1,0,.3],[.004,.028,-.012,.35,.25,.55],[0,.012,-.016,-.2,.3,.2]]:[],[0,0,0,0,0,0],[.01,-.01,0,.3,.2,0],[0,.012,.01,-.3,0,.3],[-.008,-.01,-.01,0,-.35,-.2],[.012,0,.015,.2,.35,.35]];
  return run(h,true,T,new V(.082,-.040,mean+.022),new V(-.42,.86,-.28),new V(.10,.28,.95),extra,2+on.length,S) }

// the hand that strums, holding a pick between thumb and first finger. s: string it is at (0..5), up: how far off the strings, z: where along them
export function strumHand(h,s=2.5,{z=SL-.105,lift=0}={}){ const x=openAt(0,z).x+(openAt(5,z).x-openAt(0,z).x)*s/5,P=new V(x,openAt(2,z).y+lift,z); const at=(a,b,c)=>P.clone().add(new V(a,b,c));
  const T=()=>[{at:at(-.0085,.0225,-.0040),w:2.5,dir:new V(.30,-.30,-.90).normalize(),dw:3},{at:at(.0068,.0215,.0010),w:2.5,curl:1.35,cw:2,dir:new V(-.35,-.10,-.93).normalize(),dw:2},{at:at(.020,.026,.018),w:.10,curl:1.25,cw:3},{at:at(.024,.030,.034),w:.10,curl:1.25,cw:3},{at:at(.026,.034,.050),w:.10,curl:1.2,cw:3}];
  const extra=s=>{let E=0; s.F.forEach((o,k)=>along(o.pts,(p,u)=>{const g=p.y-.0165; if(g<0&&u<2.8)E+=(g/.003)**2*.4})); for(let a=1;a<4;a++)for(let b=a+1;b<5;b++){const c=touch(s.F[a].pts,s.F[b].pts,a,b); if(c&&c.g>.0008)E+=((c.g-.0008)/.0018)**2*.5} const y=s.w.y-.052; E+=(y/.016)**2; const e=RELBOW.clone().sub(s.w).normalize(),an=Math.acos(clamp(-s.f.dot(e),-1,1)); return E+8*Math.max(0,an-.45)**2+an**2};
  const r=run(h,false,T,new V(P.x-.085,.052,P.z+.062),new V(.80,-.05,-.60),new V(.50,-.50,.70),extra,0,[[0,0,0,0,0,0],[0,.01,0,.3,0,.2],[0,-.01,0,-.3,.2,0],[.01,0,.01,0,-.3,-.3],[0,0,0,.5,.3,0]]); return {...r,P} }
export const RELBOW=new V(-.255,.050,.800); // the right forearm rests on the edge of the body
