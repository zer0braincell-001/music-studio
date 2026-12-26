import {asset,assetText} from '../aset.js';
// Sampled solo violin (VSCO 2 Community Edition, CC0). Speaks the same language as Piano in audio.js: load, voice, and it plays into the same hall.
export class Violin{
  constructor(){ this.buf={} }
  async load(ctx,tick=()=>{}){ this.loop=JSON.parse(await assetText('biola/nada/nada.json')); const K=Object.keys(this.loop); let i=0; await Promise.all(K.map(async k=>{this.buf[k]=await ctx.decodeAudioData(await asset('biola/nada/'+k+'.mp3')); tick(++i/K.length)})); this.keys=K.map(Number).sort((a,b)=>a-b) }
  // n.on, n.end in seconds, n.tied: slurred to the note before, so the bow does not start again
  voice(ctx,dst,n,when,off=0){ const k=this.keys.reduce((a,b)=>Math.abs(b-n.m)<Math.abs(a-n.m)?b:a),r=2**((n.m-k)/12),dur=n.end-n.on-off; if(dur<=.01)return null; const [a,b]=this.loop[k],s=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter(); s.buffer=this.buf[k]; s.playbackRate.value=r; s.loop=true; s.loopStart=a; s.loopEnd=b; f.type='lowpass'; f.frequency.value=2200+(n.vel/127)**1.4*13000; const v=2.3*(.40+.75*n.vel/100),at=n.tied?.035:.05,G=g.gain; const late=n.tied||off>0?.13:.03; G.setValueAtTime(0,when); G.linearRampToValueAtTime(v,when+Math.min(at,dur*.5)); if(dur>.5){G.linearRampToValueAtTime(v*1.14,when+dur*.5);G.linearRampToValueAtTime(v*.96,when+dur-.02)} else G.setValueAtTime(v,when+Math.max(at,dur-.02)); G.linearRampToValueAtTime(0,when+dur+.075); s.connect(f).connect(g).connect(dst.inp); s.start(when,late); s.stop(when+dur+.1); return s }
}
