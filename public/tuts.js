// The keyboard on the piano's start screen can be played. The pictures in tema/ were taken from one camera, so every key follows from a few measured lines:
// where it ends (near, far), how wide a white key is there, and the one line that runs straight away from the viewer (CX, the left side of middle C).
const CX=776.5, NS='http://www.w3.org/2000/svg', WHITE=[0,2,4,5,7,9,11], BLACK={0:1,1:3,3:6,4:8,5:10};
const FOTO={gelap:{h:328,w0:35,w1:267,b0:17,b1:163},terang:{h:416,w0:82,w1:312,b0:62,b1:211}}, lebar=t=>43.4+6*t;
const el=(t,a)=>{const e=document.createElementNS(NS,t); for(const k in a)e.setAttribute(k,a[k]); return e};
export class Tuts{
  // press(m, velocity) starts a note and gives back the function that lets it go
  constructor(box,press){ this.box=box; this.press=press; this.on=new Map(); this.svg=el('svg',{preserveAspectRatio:'xMidYMin slice','aria-hidden':'true'}); box.append(this.svg);
    this.svg.addEventListener('pointerdown',e=>{ if(e.button)return; try{e.target.releasePointerCapture?.(e.pointerId)}catch{} this.main(e.pointerId,e.target,e) });
    this.svg.addEventListener('pointermove',e=>{ if(this.on.has(e.pointerId))this.main(e.pointerId,document.elementFromPoint(e.clientX,e.clientY),e) });
    for(const k of ['pointerup','pointercancel'])addEventListener(k,e=>this.lepas(e.pointerId)); addEventListener('blur',()=>[...this.on.keys()].forEach(i=>this.lepas(i))) }
  gambar(mode){ if(this.mode===mode)return; this.mode=mode; const F=FOTO[mode], poly=(p,m,c)=>{const g=el('polygon',{points:p.map(q=>q.map(v=>v.toFixed(1)).join()).join(' '),class:c}); g.dataset.m=m; return g}; this.svg.setAttribute('viewBox',`0 0 1600 ${F.h}`); const w=[],b=[], x=(i,t)=>CX+i*lebar(t), tb=(F.b1-F.w0)/(F.w1-F.w0);
    for(let i=-16;i<17;i++){ const o=Math.floor(i/7),k=i-o*7,m=60+12*o+WHITE[k]; // a white key is cut away where the black ones stand
      const kr=(k+6)%7 in BLACK, kn=k in BLACK, f=(j,d,t)=>x(j,t)+d*(11.5+2.5*t/tb), s=[]; s.push([kr?f(i,1,0):x(i,0),F.w0],[kn?f(i+1,-1,0):x(i+1,0),F.w0]); if(kn)s.push([f(i+1,-1,tb),F.b1],[x(i+1,tb),F.b1]); s.push([x(i+1,1),F.w1],[x(i,1),F.w1]); if(kr)s.push([x(i,tb),F.b1],[f(i,1,tb),F.b1]); w.push(poly(s,m,'p')); if(kn){const a=x(i+1,-.05),z=x(i+1,tb); b.push(poly([[a-10.5,F.b0],[a+10.5,F.b0],[z+13,F.b1],[z-13,F.b1]],60+12*o+BLACK[k],'h'))} }
    this.svg.replaceChildren(...w,...b) }
  main(id,t,e){ const g=t?.closest?.('polygon'), old=this.on.get(id); if(old&&old.g===g)return; if(old)old.off(); if(!g||g.ownerSVGElement!==this.svg){ if(old)this.on.set(id,{g:null,off(){}}); return }
    // nearer the edge of the key sounds a little louder, as on the instrument
    const r=g.getBoundingClientRect(), v=Math.round(46+34*Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))); let gone=false,up=null; g.classList.add('on'); Promise.resolve(this.press(+g.dataset.m,v)).then(f=>{up=f; if(gone)setTimeout(()=>f?.(),90)}).catch(()=>{}); this.on.set(id,{g,off(){gone=true; g.classList.remove('on'); up?.()}}) }
  lepas(id){ this.on.get(id)?.off(); this.on.delete(id) }
}
