import {asset} from '../aset.js';
import {OPEN} from './model.js';
import {CHORD} from './chord.js';
import {saat} from './gerak.js';
// A Martin HD-28 with steel strings (Jeff Learman, CC0). Six strings, and each can only sound one note at a time.
const NADA=[40,43,46,49,52,55,58,61,64,68,71,74];
// how far each recording was from A = 440, in cents, measured: somebody playing along has a tuned guitar
const SUMBANG=[-13.5,-10,-9,-11,-8.5,-3.5,-12.5,-11.5,-15,-11.5,-12,-13.5];
export class Gitar{
  constructor(){ this.buf={}; this.on=[] }
  async load(ctx){ await Promise.all(NADA.map(async m=>{this.buf[m]=await ctx.decodeAudioData(await asset('gitar/nada/'+m+'.mp3'))})) }
  petik(ctx,dst,s,fret,when,vel=1,redam=false){ const m=OPEN[s]+fret,k=NADA.reduce((a,b)=>Math.abs(b-m)<Math.abs(a-m)?b:a),b=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter(),t=Math.max(when,ctx.currentTime); const p=this.on[s]; if(p){p.g.gain.cancelScheduledValues(t);p.g.gain.setTargetAtTime(0,t,.008);p.b.stop(t+.08)} b.buffer=this.buf[k]; b.playbackRate.value=2**((m-k-SUMBANG[NADA.indexOf(k)]/100)/12); f.type='lowpass'; f.frequency.value=redam?650:1800+vel**1.5*9000; g.gain.setValueAtTime(redam?1.5*vel:.95*vel,t); if(redam)g.gain.setTargetAtTime(0,t+.012,.022); b.connect(f).connect(g).connect(dst.inp); b.start(t); b.stop(t+(redam?.25:6.4)); this.on[s]={b,g}; return b }
  // a whole stroke; l: seconds an eighth lasts, dari: the thickest string it touches
  strum(ctx,dst,chord,when,{turun=true,l=.4,dari=0,vel=1,redam=false}={}){ const c=CHORD[chord]; for(let s=0;s<6;s++){ if(s<dari||c.senar[s]===null)continue; this.petik(ctx,dst,s,c.senar[s],when+saat(s,l,turun),vel*(turun?1-.03*s:.62+.05*s)*(.96+.08*Math.random()),redam) } }
  // the tune, softer than the strings and on none of them
  nada(ctx,dst,m,when,len,vel=.5){ const k=NADA.reduce((a,b)=>Math.abs(b-m)<Math.abs(a-m)?b:a),b=ctx.createBufferSource(),g=ctx.createGain(),t=Math.max(when,ctx.currentTime); b.buffer=this.buf[k]; b.playbackRate.value=2**((m-k-SUMBANG[NADA.indexOf(k)]/100)/12); g.gain.setValueAtTime(vel,t); g.gain.setTargetAtTime(0,t+Math.max(.12,len),.09); b.connect(g).connect(dst.inp); b.start(t); b.stop(t+len+.6); const o={b,g}; (this.mel??=new Set()).add(o); b.onended=()=>this.mel.delete(o) }
  diam(ctx){ for(const p of [...this.on,...this.mel??[]])if(p){const t=ctx.currentTime; p.g.gain.cancelScheduledValues(t); p.g.gain.setTargetAtTime(0,t,.03); try{p.b.stop(t+.25)}catch{}} this.on=[]; this.mel?.clear() }
  klik(ctx,dst,when,kuat){ const o=ctx.createOscillator(),g=ctx.createGain(); o.frequency.value=kuat?1500:1000; g.gain.setValueAtTime(kuat?.16:.09,when); g.gain.exponentialRampToValueAtTime(.0005,when+.05); o.connect(g).connect(dst.inp); o.start(when); o.stop(when+.06) }
}
