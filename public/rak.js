// The violin's start screen: every song hangs on one of four strings. G easy, D medium, A hard, E your own.
import {TINGKAT} from './biola/tingkat.js';
const $=i=>document.getElementById(i), el=(t,c,x)=>{const e=document.createElement(t); if(c)e.className=c; if(x!==undefined)e.textContent=x; return e};
// scores the player opened, kept in this browser only
export class Simpanan{
  db(){ return this.d??=new Promise((ok,no)=>{const r=indexedDB.open('music-studio',1); r.onupgradeneeded=()=>r.result.createObjectStore('lagu',{keyPath:'key'}); r.onsuccess=()=>ok(r.result); r.onerror=()=>no(r.error)}).catch(e=>{this.d=null;throw e}) }
  async run(mode,f){ const s=(await this.db()).transaction('lagu',mode).objectStore('lagu'); return new Promise((ok,no)=>{const r=f(s); r.onsuccess=()=>ok(r.result); r.onerror=()=>no(r.error)}) }
  async all(){ return (await this.run('readonly',s=>s.getAll())).sort((a,b)=>b.at-a.at) }
  put(o){ return this.run('readwrite',s=>s.put(o)) }
  del(k){ return this.run('readwrite',s=>s.delete(k)) }
}
// "Op. 9 No. 2" never breaks between a word and its number
export const utuh=t=>t.replace(/\b(Op|No|K|BWV)(\.?) (?=\d)/g,'$1$2\u00a0');
const NAMA=[...TINGKAT,'Punyamu'], cari=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
export class Rak{
  constructor({buka,hapus,tambah,busy}){ Object.assign(this,{buka,hapus,tambah,busy,lagu:[],milik:[],pus:[],lihat:null}); $('rq').oninput=()=>{this.lihat=null;this.draw()}; $('rak').onclick=e=>this.click(e) }
  get punya(){ return [...this.milik,...this.pus] }
  isi(i){ return i<3?this.lagu.filter(s=>s.t===i):this.punya }
  kartu(s,del){ const b=el('button','kartu'); b.append(el('b','',utuh(s.title)),el('span','',s.by||'Tanpa komposer')); b.lagu=s; if(!del||s.dari!=='milik')return b; const d=el('div','bungkus'),x=el('button','text','Hapus'); x.setAttribute('aria-label','Hapus '+s.title); x.hapus=s; d.append(b,x); return d }
  draw(){ const R=$('rak'), q=cari($('rq').value.trim()); R.classList.toggle('semua',!!q||this.lihat!==null);
    if(q||this.lihat!==null){ const l=q?[...this.punya,...this.lagu].filter(s=>cari(s.title+' '+s.by).includes(q)):this.isi(this.lihat), h=el('div','kepala'), k=el('button','','Kembali ke semua senar'), g=el('div','daftar'); k.dataset.kembali=1; h.append(el('h2','',q?(l.length?`${l.length} lagu cocok`:'Tidak ada lagu yang cocok'):`${NAMA[this.lihat]}, ${l.length} lagu`),k); g.append(...l.map(s=>this.kartu(s,this.lihat===3))); R.dataset.s=q?'':'gdae'[this.lihat]; R.replaceChildren(h,g); return }
    const old=[...R.querySelectorAll('.baris')].map(b=>b.scrollLeft); R.dataset.s='';
    R.replaceChildren(...NAMA.map((n,i)=>{ const l=this.isi(i), a=el('section','senar'), t=el('div','label'), h=el('h2'), b=el('div','baris'); a.dataset.s='gdae'[i]; const huruf=el('i','','GDAE'[i]); huruf.setAttribute('aria-hidden','true'); h.append(huruf,n); t.append(h); a.setAttribute('aria-label',n);
      if(l.length){ t.append(el('span','',l.length+' lagu')); const s=el('button','text','Lihat semua'); s.dataset.lihat=i; s.setAttribute('aria-label',`Lihat semua lagu, ${n}`); t.append(s); b.append(...l.slice(0,24).map(s=>this.kartu(s))) }
      if(i===3&&l.length<4){ const c=el('button','kosong','Tambah lagumu'); c.dataset.tambah=1; b.append(c); if(!l.length)b.append(el('p','','Partitur dan MIDI yang kamu buka tersimpan di sini, di perangkat ini.')) }
      a.append(t,b); return a })); R.querySelectorAll('.baris').forEach((b,i)=>b.scrollLeft=old[i]||0) }
  click(e){ const b=e.target.closest('button'); if(!b||this.busy())return; if(b.dataset.lihat){this.lihat=+b.dataset.lihat;this.draw();$('home').scrollTop=0;$('rak').querySelector('.kepala button').focus({preventScroll:true});return}
    if(b.dataset.kembali){const i=this.lihat;this.lihat=null;$('rq').value='';this.draw();($('rak').querySelector(`[data-lihat="${i}"]`)||$('rq')).focus({preventScroll:true});return} if(b.dataset.tambah)return this.tambah();
    if(b.hapus){ if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Yakin hapus?';b.onblur=()=>{delete b.dataset.sure;b.textContent='Hapus'};return} b.onblur=null; return this.hapus(b.hapus) }
    if(b.lagu)this.buka(b.lagu) }
}
