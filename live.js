// Live input: a piano on a USB cable (Web MIDI) or the computer keyboard. Produces notes in seconds.
const KEYS='awsedftgyhujkolp;'.split('');
export class Live{
  constructor(on){ this.cb=on; this.oct=60; this.held=new Map(); this.notes=[]; this.pedal=[]; this.t0=0; this.on=false; this.down=false; this.inputs=[] }
  static blocked(){ const p=document.permissionsPolicy||document.featurePolicy; try{return !!p&&!p.allowsFeature('midi')}catch{return false} }
  static async connect(cb){ if(!navigator.requestMIDIAccess)throw Object.assign(Error('Browser ini tidak bisa membaca piano lewat kabel. Pakai Chrome atau Edge di laptop.'),{kind:'browser'}); let a; try{a=await navigator.requestMIDIAccess({sysex:false})}catch(e){ throw Live.blocked()?Object.assign(Error('blocked'),{kind:'blocked'}):!/NotAllowed|Security/.test(e.name)?Object.assign(Error('Chrome tidak bisa membuka MIDI di laptop ini. Colok dan nyalakan pianonya, tutup aplikasi musik lain yang memakainya, lalu coba lagi.'),{kind:'system'}):Object.assign(Error('Izin MIDI ditolak. Klik ikon di kiri alamat halaman, izinkan MIDI, lalu coba lagi.'),{kind:'denied'}) }
    const L=new Live(cb); const scan=()=>{ L.inputs=[...a.inputs.values()].filter(i=>i.state==='connected'&&!/through/i.test(i.name||'')); L.inputs.forEach(i=>i.onmidimessage=e=>L.midi(e)); cb({type:'device',names:L.inputs.map(i=>i.name||'Piano')}) }; a.onstatechange=scan; L.access=a; scan(); return L }
  time(ts){ return ((ts||performance.now())-this.t0)/1000 }
  midi(e){ const [s,a,b]=e.data; const c=s&0xf0; if((s&15)===9)return; if(c===0x90&&b)this.press(a,b,e.timeStamp); else if(c===0x80||c===0x90)this.release(a,e.timeStamp); else if(c===0xb0&&a===64)this.sustain(b>=64,e.timeStamp) }
  start(){ this.notes=[];this.pedal=[];this.held.clear();this.t0=performance.now();this.on=true;this.down=false }
  press(m,vel,ts){ if(!this.on||m<21||m>108)return; if(this.held.has(m))this.release(m,ts); const n={m,vel,on:Math.max(0,this.time(ts)),off:Infinity,hand:m>=60?'R':'L',part:'live'}; this.notes.push(n); this.held.set(m,n); this.cb({type:'on',n}) }
  release(m,ts){ const n=this.held.get(m); if(!n)return; this.held.delete(m); n.off=Math.max(n.on+.03,this.time(ts)); this.cb({type:'off',n}) }
  sustain(d,ts){ if(d===this.down)return; this.down=d; if(this.on)this.pedal.push([this.time(ts),d?1:0]); this.cb({type:'pedal',down:d}) }
  stop(){ for(const m of [...this.held.keys()])this.release(m); if(this.down){this.pedal.push([this.time(),0]);this.down=false} this.on=false; return {notes:this.notes,pedal:this.pedal} }
  // computer keyboard: A is C, W is C sharp, and so on; Z and X change the octave
  key(e,down){ if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return false; const k=e.key.toLowerCase(); if(down&&(k==='z'||k==='x')){this.oct=Math.min(96,Math.max(24,this.oct+(k==='x'?12:-12)));this.cb({type:'octave',oct:this.oct/12-1});return true} const i=KEYS.indexOf(k); if(i<0)return false; this.map??={}; if(down){const m=this.oct+i;this.map[k]=m;this.press(m,78,e.timeStamp)}else if(this.map[k]!==undefined){this.release(this.map[k],e.timeStamp);delete this.map[k]} return true }
}
