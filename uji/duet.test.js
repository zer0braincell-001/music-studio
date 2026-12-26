import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import {readMidi,players,who} from '../public/score.js'; import {writeMidi} from '../public/skor.js';
const S=JSON.parse(fs.readFileSync(new URL('../public/songs.json',import.meta.url))), open=s=>{const b=Buffer.from(s.mid,'base64');return readMidi(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
const same=(a,b)=>a.filter((x,i)=>x===b[i]).length/a.length;
for(const s of S)test(`${s.title}: ${s.duet?'duet':'satu orang'}`,()=>{const r=open(s); assert.equal(players(r.notes,r.lines),!!s.duet)});
for(const s of S.filter(s=>s.duet)){ const truth=()=>{const r=open(s); players(r.notes,r.lines,2); return r}, merge=(r,f)=>{const n=r.notes.map(n=>({...n,part:f(n)}));players(n,{names:{}},2);return n.map(who)};
  test(`${s.title}: dua pemain tercampur di jalur kanan dan kiri`,()=>{const r=truth(); assert.ok(same(r.notes.map(who),merge(r,n=>n.hand))>.93)});
  test(`${s.title}: satu jalur per pemain`,()=>{const r=truth(),t=r.notes.map(n=>n.pl===2),m=merge(r,n=>'p'+n.pl).map(h=>h.endsWith('2')); assert.ok(same(t,m)>.85)});
  test(`${s.title}: MIDI yang disimpan terbuka lagi sebagai duet yang sama`,async()=>{const r=truth(),q=readMidi(await writeMidi(r.notes,r.pedal,s.title).arrayBuffer()); assert.equal(players(q.notes,q.lines),true); const c=l=>['R','L','R2','L2'].map(h=>l.filter(n=>who(n)===h).length).join(); assert.equal(c(q.notes),c(r.notes))}) }
test('bisa dikembalikan ke satu orang',()=>{const r=open(S.find(s=>s.duet)); players(r.notes,r.lines); assert.equal(players(r.notes,r.lines,1),false); assert.ok(r.notes.every(n=>n.pl===undefined))});
