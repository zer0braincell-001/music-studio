// Membuat ikon tab dan ikon layar utama dari logo di index.html (<symbol id="logo">), jadi bentuknya hanya ditulis sekali.
import fs from 'node:fs'; import {createRequire} from 'node:module';
const at=f=>new URL('../public/'+f,import.meta.url), isi=fs.readFileSync(at('index.html'),'utf8').match(/<symbol id="logo"[^>]*>([\s\S]*?)<\/symbol>/)[1].replaceAll('currentColor','#fff0d8');
const ikon=(tepi,sudut)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-tepi} ${-tepi} ${64+2*tepi} ${64+2*tepi}"><rect x="${-tepi}" y="${-tepi}" width="${64+2*tepi}" height="${64+2*tepi}" rx="${sudut}" fill="#1f2a44"/>${isi}</svg>`;
fs.writeFileSync(at('ikon.svg'),ikon(7,18)+'\n');
const {chromium}=createRequire(import.meta.url)('playwright'), b=await chromium.launch(), p=await b.newPage({viewport:{width:180,height:180}});
// iOS membulatkan sudutnya sendiri
await p.setContent(`<style>body{margin:0}svg{display:block}</style>${ikon(13,0)}`); await p.screenshot({path:at('ikon-180.png').pathname}); await b.close();
