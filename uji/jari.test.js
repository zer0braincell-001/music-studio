import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import {register} from 'node:module';
const three=new URL('../public/lib/three.module.js',import.meta.url).href; register('data:text/javascript,'+encodeURIComponent(`export async function resolve(s,c,n){return s==='three'?{url:${JSON.stringify(three)},shortCircuit:true}:n(s,c)}`));
const {plan,Hand}=await import('../public/motion.js'), hd=JSON.parse(fs.readFileSync(new URL('../public/hand.json',import.meta.url)));
const play=(l,dt,hand='R')=>{const notes=l.map((m,i)=>({m,vel:70,hand,on:i*dt,off:i*dt+dt*.8})); const H=new Hand(hd),p=plan(notes,1.6,l.length*dt+5,H); return {f:notes.map(n=>n.f),p,H}};
test('loncatan lebar: kelingking di atas, jempol di bawah',()=>assert.deepEqual(play([80,99,82,99,75,99,75,99],.16).f,[1,5,1,5,1,5,1,5]));
test('tangan kiri: bas jauh dimainkan kelingking',()=>{const f=play([36,60,36,60,36,60,36,60],.2,'L').f; assert.ok(f.every((x,i)=>i%2?x<=2:x===5),f.join())});
test('not berulang cepat berganti jari',()=>{for(const m of [77,78]){const f=play(Array(12).fill(m),.11).f; assert.ok(f.every((x,i)=>!i||x!==f[i-1]),f.join()); assert.ok(new Set(f).size>=3,f.join())}});
test('not berulang pelan boleh satu jari',()=>{const f=play(Array(8).fill(76),.6).f; assert.equal(new Set(f).size,1)});
test('lengan berputar di oktaf bergantian',()=>{const {p}=play([60,72,60,72,60,72,60,72,60,72],.18), r=[...p.R.Ro].slice(120,600).map(x=>x*57.3); assert.ok(Math.max(...r)-Math.min(...r)>14)});
test('tangga nada tetap wajar',()=>{const f=play([60,62,64,65,67,69,71,72],.2).f; assert.deepEqual(f,[1,2,3,1,2,3,4,5])});
// real pianists: 12.6 degrees of wrist over eight notes, and the hand hangs a little below the arm (Goebl & Palmer 2013)
test('pergelangan ikut bernapas, tidak kaku',()=>{const {p,H}=play([60,62,64,65,67,65,64,62,60,62,64,65,67,65,64,62,60],.25),v=[]; for(let t=1.7;t<5.5;t+=1/60){H.pose(p.R,null,t); const k=H.P[H.C[2][0]].clone().applyMatrix4(H.base).sub(H.w).normalize(),a=H.dir.clone().negate().normalize(); v.push((Math.asin(k.y)-Math.asin(a.y))*180/Math.PI)} const r=Math.max(...v)-Math.min(...v); assert.ok(r>6&&r<30,'rentang '+r.toFixed(1))});
