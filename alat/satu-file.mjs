// Bundles the whole app into one HTML file that opens with a double click.
import {build} from 'esbuild'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','public'), at=f=>path.join(root,f), lib=f=>at('lib/'+f);
const out=await build({entryPoints:[at('app.js')],bundle:true,format:'esm',minify:true,legalComments:'none',write:false,alias:{three:lib('three.module.js'),mediabunny:lib('mediabunny.js'),...Object.fromEntries(['environments/RoomEnvironment.js','geometries/RoundedBoxGeometry.js','utils/BufferGeometryUtils.js'].map(x=>['three/addons/'+x,lib(x)]))}});
const js=out.outputFiles[0].text.replaceAll('</script','<\\/script'), dir=(d,e)=>fs.readdirSync(at(d)).filter(f=>f.endsWith(e)).sort().map(f=>d+'/'+f);
// the model is stored as base64 text; put each file back together under its own name
const model=n=>Buffer.concat(dir('dengar','.txt').filter(f=>f.startsWith(`dengar/${n}.`)).map(f=>Buffer.from(fs.readFileSync(at(f),'utf8').trim(),'base64')));
const files=[...['a.onnx','b.onnx','c.onnx','front.bin'].map(n=>['dengar/'+n,model(n)]),...['hand.json','songs.json','dengar/ort.wasm','dengar/worker.js','lib/verovio-module.mjs','lib/verovio.mjs',...dir('piano','.mp3'),...dir('look','.jpg')].map(f=>[f,fs.readFileSync(at(f))])];
const tags=files.map(([f,d])=>{const raw=/\.(mp3|jpg)$/.test(f), z=raw?d:zlib.gzipSync(d,{level:9}), use=z.length<d.length*.97; return `<script type="text/plain" id="aset:${f}"${use?' data-z=1':''}>${(use?z:d).toString('base64')}</script>`}).join('\n');
const html=fs.readFileSync(at('index.html'),'utf8').replace(/<script type="importmap">[\s\S]*?<\/script>\s*<script type="module" src="app.js"><\/script>/,()=>`${tags}\n<script>globalThis.__ASET=true</script>\n<script type="module">${js}</script>`).replace(/<link rel="artifact-thumbnail"[^>]*>\n?|<meta name="claude:search"[^>]*>\n?/g,'');
fs.mkdirSync(path.join(root,'..','hasil'),{recursive:true}); fs.writeFileSync(path.join(root,'..','hasil/Music Studio.html'),html); console.log('hasil/Music Studio.html',(html.length/1e6).toFixed(1)+' MB');
