// The start screen of the guitar: four strings, as for the violin, each with a kind of lesson hanging on it.
import {CHORD,MULAI,BARRE,DASAR,dari,cari} from './chord.js';
import {LAGU,POLA,cariLagu,kata,kelompok,esc,ringkas} from './lagu.js';
import {diagram,panah} from './gambar.js';
const kChord=k=>`<button class="kartu ch${k.length>3?' pjg':''}" data-k="${k}"><b>${k}</b>${diagram(k)}</button>`,
 kAkar=d=>`<button class="kartu ak" data-r="${d}"><b>${d}</b><span>${dari(d).length} chord</span></button>`,
 kPola=p=>`<button class="kartu po" data-p="${p.id}"><b>${p.nama}</b><span class="arah" aria-hidden="true">${[...p.pola].map((j,e)=>`<i class="${e%2?'':'ket'}">${panah(j)}</i>`).join('')}</span></button>`,
 kLagu=s=>`<button class="kartu" data-l="${s.id}"><b>${esc(s.title)}</b><span>${ringkas(s.pakai)}</span></button>`, kTambah='<button class="kartu tb" data-tambah="1"><b>Tambah lagumu</b><span>Teks chord atau file</span></button>';
const RAK=[
 {nama:'Chord pertama',n:MULAI.length+' chord',isi:()=>MULAI.map(kChord).join('')},
 {nama:'Semua chord',n:Object.keys(CHORD).length+' chord',isi:()=>`<button class="kartu ak" data-r="barre"><b>Barre</b><span>F, Bm, Bb</span></button>`+DASAR.map(kAkar).join(''),semua:()=>DASAR.map(d=>`<h3>${d}</h3><div class="daftar">${dari(d).map(kChord).join('')}</div>`).join('')},
 {nama:'Strum',n:POLA.length+' pola',isi:()=>POLA.map(kPola).join('')},
 {nama:'Lagu',get n(){return LAGU.length+' lagu'},isi:()=>{ const g=kelompok(LAGU),l=g.flatMap(q=>q.l); return kTambah+l.slice(0,24).map(kLagu).join('') },semua:()=>kelompok(LAGU).map((g,i)=>`<h3>${g.nama}, ${g.l.length} lagu</h3><div class="daftar">${i?'':kTambah}${g.l.map(kLagu).join('')}</div>`).join('')}];
export class Awal{
  constructor(H){ this.H=H; this.lihat=null; const $=this.$=q=>H.root.querySelector(q); $('#g-rq').oninput=()=>{this.lihat=null;this.draw()}; $('#g-mulai').onclick=()=>H.P.pernah?H.ke(H.P.hal):this.buka({k:'Em'}); $('#g-senar').onclick=e=>{ const b=e.target.closest('button'); if(!b)return; if(b.dataset.lihat){this.lihat=+b.dataset.lihat;this.draw();H.root.scrollTop=0;$('#g-senar .kepala button').focus({preventScroll:true})} else if(b.dataset.kembali){this.lihat=null;$('#g-rq').value='';this.draw();$('#g-rq').focus({preventScroll:true})} else if(b.dataset.tambah)H.impor(); else this.buka(b.dataset) } }
  buka(d){ const P=this.H.P; if(d.k){P.chord=d.k; P.rak=MULAI.includes(d.k)?'mulai':BARRE.includes(d.k)?'barre':DASAR.find(q=>dari(q).includes(d.k)); if(P.ke===d.k)P.ke=d.k==='G'?'C':'G'; this.H.ke('chord',false)} else if(d.r){P.chord=d.r==='barre'?'F':d.r; P.rak=d.r; if(P.ke===P.chord)P.ke=P.chord==='G'?'C':'G'; this.H.ke('chord',false)} else if(d.p){P.pola=d.p; this.H.ke('strum')} else if(d.l){P.lagu=d.l; this.H.ke('lagu')} }
  get terakhir(){ const P=this.H.P; return P.hal==='lagu'?LAGU.find(s=>s.id===P.lagu)?.title??'lagu':P.hal==='strum'?'pola strum':'chord '+P.chord }
  draw(){ const $=this.$,R=$('#g-senar'),q=$('#g-rq').value.trim(),P=this.H.P; $('#g-lanjut').hidden=!P.pernah; $('#g-lanjut').textContent='Kembali ke '+this.terakhir; $('#g-mulai').textContent=P.pernah?'Lanjut belajar':'Mulai dari nol'; R.classList.toggle('semua',!!q||this.lihat!==null);
    const kembali='<button data-kembali="1">Kembali ke semua pelajaran</button>'; if(q){ const c=cari(q),t=kata(q),h=[...c.map(kChord),...POLA.filter(p=>kata(p.nama).includes(t)&&t.length>1).map(kPola),...(t.length>1?cariLagu(q,false):[]).map(kLagu)]; R.innerHTML=`<div class="kepala"><h2>${h.length?h.length+' yang cocok':'Tidak ada yang cocok. Coba tulis Bm, F#7, atau judul lagu.'}</h2>${kembali}</div><div class="daftar">${h.join('')}</div>`; return }
    if(this.lihat!==null){ const r=RAK[this.lihat]; R.innerHTML=`<div class="kepala"><h2>${r.nama}, ${r.n}</h2>${kembali}</div>${r.semua()}`; return }
    const old=[...R.querySelectorAll('.baris')].map(b=>b.scrollLeft); R.innerHTML=RAK.map((r,i)=>`<section class="senar" data-s="${'gdae'[i]}" aria-label="${r.nama}"><div class="label"><h2><i aria-hidden="true">${i+1}</i>${r.nama}</h2><span>${r.n}</span>${r.semua?`<button class="text" data-lihat="${i}">Lihat semua</button>`:''}</div><div class="baris">${r.isi()}</div></section>`).join(''); R.querySelectorAll('.baris').forEach((b,i)=>b.scrollLeft=old[i]||0) }
}
