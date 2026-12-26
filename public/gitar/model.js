// Steel-string acoustic guitar, built from real measurements (metres): a dreadnought, scale 645 mm, nut 44 mm, body 508 x 397 x 121 mm, neck joined at the 14th fret.
// Axes as for the violin: z runs from the nut (0) to the saddle (SL), the head is at -z, y points away from the top plate. Looking at the front with the head up, low E is at -x and high E at +x.
import * as THREE from 'three';
import {mergeGeometries,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {loft,tube} from '../biola/model.js';
const V=THREE.Vector3,V3=(x,y,z)=>new V(x,y,z),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const SL=.645, FRETS=20, OPEN=[40,45,50,55,59,64], RAD=[.00068,.00054,.00041,.00031,.00021,.00015], TOP=-.0075, FRET=.0011;
const CR=.406, NX=i=>-.0186+i*.00744, BX=i=>-.0275+i*.0110;
export const fretZ=n=>SL*(1-2**(-n/12)), JOIN=fretZ(14), END=fretZ(FRETS)+.004, HOLE={z:JOIN+.152,r:.0505};
export const board=x=>-x*x/(2*CR), halfW=z=>mix(.0220,.0282,clamp(z/END,-.05,1)), depth=z=>mix(.0205,.0232,clamp(z/.32,0,1));
export const openAt=(s,z)=>{const t=z/SL,x=mix(NX(s),BX(s),t); return V3(x,mix(.0018,.0060,t)+board(x),z)};
// where a fingertip presses: t 0 at the fret behind, 1 at the fret in front
export const spotZ=(fret,t=.72)=>mix(fretZ(fret-1),fretZ(fret),t);
export const pressed=(s,fret,t)=>{const z=spotZ(fret,t),x=openAt(s,z).x; return V3(x,board(x)+RAD[s]+.0004,z)};
export function stringPath(s,fret){ if(!fret)return [openAt(s,0),openAt(s,SL)]; const f=openAt(s,fretZ(fret)); f.y=board(f.x)+FRET+RAD[s]; const b=openAt(s,fretZ(fret-1)); b.y=fret>1?Math.max(board(b.x)+FRET+RAD[s],mix(openAt(s,0).y,f.y,.9)):b.y; return fret>1?[openAt(s,0),b,pressed(s,fret),f,openAt(s,SL)]:[b,pressed(s,fret),f,openAt(s,SL)] }

// body outline: half width against distance from the neck joint, millimetres
const HALF=(()=>{const c=new THREE.CatmullRomCurve3([[0,0],[30,.6],[70,4.5],[108,17],[134,42],[145,76],[146,108],[141,140],[136,172],[136.5,200],[145,232],[163,268],[182,306],[195,344],[198.500,378],[193,416],[175,452],[142,481],[98,499],[50,506.500],[0,508]].map(p=>V3(p[0],p[1],0)),false,'centripetal'),o=c.getSpacedPoints(110); o[0].x=0;o[110].x=0; return o})();
const OUT=[...HALF,...HALF.slice(1,-1).reverse().map(p=>V3(-p.x,p.y,0))], inset=mm=>OUT.map((p,i)=>{const n=OUT.length,d=OUT[(i+1)%n].clone().sub(OUT[(i+n-1)%n]).normalize(); return V3(p.x-d.y*mm,p.y+d.x*mm,0)});
const flat=(sh,y,n=48)=>{const g=new THREE.ShapeGeometry(sh,n); g.deleteAttribute('uv'); g.rotateX(Math.PI/2); g.translate(0,y,0); const a=g.attributes.normal; if(a.getY(0)<0){const x=g.index.array; for(let i=0;i<x.length;i+=3){const t=x[i];x[i]=x[i+1];x[i+1]=t} g.computeVertexNormals()} return g};
const crease=(g,a=.6)=>toCreasedNormals(g,a), clean=g=>{const r=g.index?g.toNonIndexed():g; for(const a of ['uv','uv1'])r.deleteAttribute(a); return r};
const shape=pts=>{const s=new THREE.Shape(); pts.forEach((p,i)=>i?s.lineTo(p.x/1e3,JOIN+p.y/1e3):s.moveTo(p.x/1e3,JOIN+p.y/1e3)); s.closePath(); return s};
const ringGeo=(a,b,y)=>{const g=new THREE.RingGeometry(a,b,96); g.deleteAttribute('uv'); g.rotateX(-Math.PI/2); g.translate(0,y,HOLE.z); return g};
// the head leans back from the nut
const LEAN=.23, head=(x,up,d)=>V3(x,-.0010-Math.sin(LEAN)*d+Math.cos(LEAN)*up,-.0055-Math.cos(LEAN)*d-Math.sin(LEAN)*up);
const POST=[[-1,.128],[-1,.088],[-1,.048],[1,.048],[1,.088],[1,.128]].map(([m,d],s)=>({m,d:s<3?[.048,.088,.128][s]:[.128,.088,.048][s-3],x:m*mix(.0195,.0235,clamp((d-.048)/.08,0,1))}));
export const pegPts=[0,1,2,3,4,5].map(s=>{const p=POST[s]; return [openAt(s,0),V3(NX(s),.0008,-.0052),head(p.x-p.m*.0030,.0075,p.d)]});
export const tailPts=[0,1,2,3,4,5].map(s=>[openAt(s,SL),V3(BX(s),TOP+.0092,SL+.0125)]);

export function guitar(){ const parts=[],put=(name,g,mat,o={})=>parts.push({name,g,mat,...o});
  { const s=shape(OUT),h=new THREE.Path(); h.absarc(0,HOLE.z,HOLE.r,0,Math.PI*2,true); s.holes.push(h); put('top',flat(s,TOP,96),'spruce',{double:true}); }
  { const deep=z=>mix(.100,.121,clamp(z/508,0,1)),rows=[0,.03,.25,.5,.75,.97,1].map(t=>OUT.map(p=>{const e=t===0||t===1?0:0; return V3(p.x/1e3-e,mix(TOP,TOP-deep(p.y),t),JOIN+p.y/1e3)})); put('ribs',loft(rows,false),'sono',{double:true}); const b=flat(shape(OUT),0); const a=b.attributes.position; for(let i=0;i<a.count;i++)a.setY(i,TOP-deep((a.getZ(i)-JOIN)*1e3)); b.computeVertexNormals(); put('back',b,'sono',{double:true}); }
  const strip=(a,b,y0,y1=y0)=>{const A=inset(a),B=inset(b),n=A.length,pos=[],id=[]; A.forEach((p,i)=>pos.push(p.x/1e3,y0,JOIN+p.y/1e3,B[i].x/1e3,y1,JOIN+B[i].y/1e3)); for(let i=0;i<n;i++){const p=i*2,q=((i+1)%n)*2; id.push(p,p+1,q,q,p+1,q+1)} const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(id); g.computeVertexNormals(); return g};
  put('binding',strip(-.5,2.4,TOP+.0002),'pearl',{double:true,noshadow:true}); put('binding',strip(-.6,-.6,TOP+.0002,TOP-.0060),'pearl',{double:true,noshadow:true}); for(const [a,b] of [[2.4,3.1],[4.4,5.0]])put('purfling',strip(a,b,TOP+.00022),'ink',{double:true,noshadow:true});
  // sound hole: the dark inside, and rings around it
  { const c=new THREE.CylinderGeometry(HOLE.r,HOLE.r,.004,96,1,true); c.translate(0,TOP-.002,HOLE.z); put('rim',clean(c),'spruce',{double:true,noshadow:true}); const d=new THREE.CircleGeometry(HOLE.r*1.7,64); d.rotateX(-Math.PI/2); d.translate(0,TOP-.045,HOLE.z); put('dalam',clean(d),'hole',{noshadow:true}); const w=new THREE.CylinderGeometry(HOLE.r*1.02,HOLE.r*1.6,.043,64,1,true); w.translate(0,TOP-.0245,HOLE.z); put('dalam',clean(w),'hole',{double:true,noshadow:true});
    for(const [a,b,m] of [[.0540,.0550,'ink'],[.0562,.0600,'ink'],[.0570,.0592,'pearl'],[.0612,.0622,'ink']])put('ros',ringGeo(a,b,TOP+(m==='pearl'?.00040:.00025)),m,{noshadow:true}) }
  // pickguard
  { const s=new THREE.Shape(),z=HOLE.z; const p=[[.0285,z-.0560],[.052,z-.052],[.080,z-.034],[.0965,z-.004],[.0985,z+.030],[.0900,z+.066],[.0740,z+.0880],[.0600,z+.0860],[.0500,z+.066],[.0480,z+.0420]]; s.moveTo(p[0][0],p[0][1]); const c=new THREE.CatmullRomCurve3(p.map(q=>V3(q[0],q[1],0)),false,'centripetal'); c.getPoints(70).forEach(q=>s.lineTo(q.x,q.y)); for(let k=0;k<=24;k++){const a=mix(.72,-1.02,k/24); s.lineTo(Math.cos(a)*.0632,z+Math.sin(a)*.0632)} put('guard',flat(s,TOP+.0009),'guard',{double:true}) }
  // neck, heel, fingerboard, frets, dots
  { const s=[]; for(const z of [-.002,.0,.03,.08,.14,.20,.26,.295,.315,.332,.345,JOIN+.001]){const h=ss(.285,JOIN,z)**1.6,w=halfW(z)-.0002,t=-.0060,d=depth(z)-.0060+h*.074; s.push([...Array(36)].map((_,k)=>{const a=k/35*Math.PI; return V3(-Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**mix(.86,.72,h)*w*mix(1,.86,h*Math.sin(a)),t-Math.sin(a)**mix(.82,1,h)*d,z)}))} put('neck',crease(loft(s),1),'mahoni') }
  { const s=[],zs=[0,.0004,.1,.2,.3,END-.0004,END]; for(const z of zs){const e=z===0||z===END?.99:1,w=halfW(z)*e,a=[]; for(let k=0;k<=16;k++){const x=mix(-w,w,k/16); a.push(V3(x,board(x)-(e<1?.0003:0),z))} a.push(V3(w,-.0062,z),V3(-w,-.0062,z)); s.push(a)} put('board',crease(loft(s),.5),'ebony') }
  { const g=[]; for(let n=1;n<=FRETS;n++){const z=fretZ(n),w=halfW(z)-.0004,p=[]; for(let k=0;k<=14;k++){const x=mix(-w,w,k/14); p.push(V3(x,board(x)+FRET*.25-(k===0||k===14?.0006:0),z))} const t=tube(p,.0010,8); g.push(clean(t))} put('fret',mergeGeometries(g),'metal') }
  { const g=[]; const dot=(x,z)=>{const c=new THREE.CircleGeometry(.0031,28); c.rotateX(-Math.PI/2); c.translate(x,board(x)+.00012,z); g.push(clean(c))}; for(const n of [3,5,7,9,15,17])dot(0,spotZ(n,.5)); dot(-.0125,spotZ(12,.5)); dot(.0125,spotZ(12,.5)); put('titik',mergeGeometries(g),'pearl',{noshadow:true}) }
  { const g=new RoundedBoxGeometry(.0436,.0092,.0055,3,.0009); g.translate(0,-.0034,-.0028); put('nut',clean(g),'pearl') }
  // head: a flat paddle, six posts, six buttons
  { const o=[[.0218,.0],[.0235,.010],[.0290,.024],[.0330,.036],[.0355,.080],[.0375,.150],[.0375,.178],[.0360,.1810],[0,.1815]]; const w=d=>{for(let i=0;i<o.length-1;i++)if(d<=o[i+1][1])return mix(o[i][0],o[i+1][0],(d-o[i][1])/(o[i+1][1]-o[i][1])); return 0}; for(const [m,t0,t1] of [['mahoni',-.0145,-.0011],['ebony',-.0010,.0004]]){const s=[]; for(let i=0;i<=60;i++){const d=mix(0,.1808,i/60),x=w(d); s.push([head(-x,t1,d),head(x,t1,d),head(x,t0,d),head(-x,t0,d)])} put('head',crease(loft(s),.4),m)}
    const R=new THREE.Matrix4().makeRotationX(-LEAN),at=(g,x,u,d)=>{g.applyMatrix4(R); const p=head(x,u,d); g.translate(p.x,p.y,p.z); return clean(g)}, g=[],b=[]; for(const {m,d,x} of POST){ g.push(at(new THREE.CylinderGeometry(.0030,.0030,.0140,20),x,.0062,d),at(new THREE.CylinderGeometry(.0060,.0064,.0018,28),x,.0012,d)); const sh=new THREE.CylinderGeometry(.0017,.0017,.026,12); sh.rotateZ(Math.PI/2); g.push(at(sh,m*.038,-.0125,d)); const k=new RoundedBoxGeometry(.0115,.0085,.0185,4,.0038); b.push(at(k,m*.0560,-.0125,d)) } put('peg',mergeGeometries(g),'metal'); put('peg',mergeGeometries(b),'metal');
    POST.forEach(({x,d,m},s)=>{const p=[]; for(let i=0;i<=50;i++){const t=i/50,a=t*Math.PI*2*3.2; p.push(head(x-m*Math.cos(a)*.0034,.0080-t*.0032,d-Math.sin(a)*.0034))} put('coil',tube(p,Math.max(.00034,RAD[s]*.8),6),'metal',{noshadow:true})}) }
  // bridge, saddle, pins
  { const s=new THREE.Shape(); s.moveTo(-.076,-.0125); s.lineTo(.076,-.0125); s.quadraticCurveTo(.0785,.001,.076,.0145); s.lineTo(.050,.0145); s.quadraticCurveTo(.036,.0150,.030,.0200); s.quadraticCurveTo(0,.0255,-.030,.0200); s.quadraticCurveTo(-.036,.0150,-.050,.0145); s.lineTo(-.076,.0145); s.quadraticCurveTo(-.0785,.001,-.076,-.0125); const g=new THREE.ExtrudeGeometry(s,{depth:.0066,bevelEnabled:true,bevelThickness:.0014,bevelSize:.0012,bevelSegments:3,curveSegments:16}); g.deleteAttribute('uv'); g.rotateX(Math.PI/2); g.translate(0,TOP+.0078,SL+.002); g.computeVertexNormals(); put('bridge',crease(g,.7),'ebony');
    const d=[]; for(let k=0;k<=16;k++){const x=mix(-.0365,.0365,k/16); d.push(V3(x,mix(.0060,.0060,.5)+board(x)-.0011,SL))} put('saddle',tube(d,.0012,10),'pearl'); const w=new RoundedBoxGeometry(.073,.0050,.0024,2,.0006); w.translate(0,.0024,SL); put('saddle',clean(w),'pearl');
    const p=[]; for(let i=0;i<6;i++){const c=new THREE.SphereGeometry(.0033,16,12); c.scale(1,.75,1); c.translate(BX(i),TOP+.0100,SL+.0142); p.push(clean(c))} put('pin',mergeGeometries(p),'pearl') }
  return parts }
