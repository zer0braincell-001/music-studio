// Files the app needs: from beside the page, or from inside it in the one-file version.
const I=globalThis.__ASET;
const un=async b=>b64(b).buffer;
// model weights travel as text, because this kind of file is not served as is
const PARTS={'dengar/a.onnx':2,'dengar/b.onnx':1,'dengar/c.onnx':1,'dengar/front.bin':1};
const b64=t=>{if(Uint8Array.fromBase64)return Uint8Array.fromBase64(t); const s=atob(t),o=new Uint8Array(s.length); for(let i=0;i<s.length;i++)o[i]=s.charCodeAt(i); return o};
export async function asset(p){ if(I){const el=document.getElementById('aset:'+p); if(!el)throw new Error('Berkas '+p+' tidak ada.'); let b=await un(el.textContent.trim()); if(el.dataset.z)b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); return b} if(PARTS[p]){const l=await Promise.all(Array.from({length:PARTS[p]},async(_,i)=>{const r=await fetch(`${p}.${i}.txt`); if(!r.ok)throw new Error('Pembaca audio gagal dimuat ('+r.status+').'); return b64((await r.text()).trim())})); const o=new Uint8Array(l.reduce((a,x)=>a+x.length,0)); let k=0; for(const x of l){o.set(x,k);k+=x.length} return o.buffer} const r=await fetch(p); if(!r.ok)throw new Error('Berkas '+p+' gagal dimuat ('+r.status+').'); return r.arrayBuffer() }
export const assetText=async p=>new TextDecoder().decode(await asset(p));
export async function workerURL(p){ return I?URL.createObjectURL(new Blob([await asset(p)],{type:'text/javascript'})):new URL(p,location.href).href }
export async function assetModule(p){ if(!I)return import(new URL(p,location.href).href); const u=URL.createObjectURL(new Blob([await asset(p)],{type:'text/javascript'})); return import(/* @vite-ignore */u) }
