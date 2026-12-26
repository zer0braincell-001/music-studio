// Strumming patterns and songs. A pattern: one sign per eighth, D down, U up, X down and damped, - the hand passes in the air.
export const POLA=[
 {id:'turun',nama:'Turun saja',birama:4,pola:'D-D-D-D-',kata:'Satu strum turun di tiap ketukan. Mulai dari sini.'},
 {id:'turun-naik',nama:'Turun naik',birama:4,pola:'DUDUDUDU',kata:'Turun di ketukan, naik di antaranya. Naiknya ringan, cukup kena senar yang tipis.'},
 {id:'pop',nama:'Pop',birama:4,pola:'D-DU-UDU',kata:'Turun, turun naik, naik turun naik. Tanganmu tetap turun di ketukan 3, tapi tidak kena senar.'},
 {id:'redam',nama:'Dengan redam',birama:4,pola:'D-XUD-XU',kata:'Di ketukan 2 dan 4, telapak kanan menempel di senar begitu strum, jadi bunyinya pendek.'},
 {id:'tiga',nama:'Tiga ketukan',birama:3,pola:'D-DUDU',kata:'Untuk lagu yang dihitung satu dua tiga.'}];
// A song: one entry per bar, "chord: word word word", a word for each beat, . for none, _ for a space. Two chords in a bar: "D,G:".
const L=[
 {id:'lou',title:'Skip to My Lou',by:'Lagu rakyat Amerika',birama:4,bpm:92,pola:'D-D-D-D-',bar:'G:Lou, Lou, skip_to_my Lou,|D:Lou, Lou, skip_to_my Lou,|G:Lou, Lou, skip_to_my Lou,|D,G:skip_to_my Lou,_my dar ling.|G:Fly\'s_in_the buttermilk, shoo,_fly, shoo,|D:Fly\'s_in_the buttermilk, shoo,_fly, shoo,|G:Fly\'s_in_the buttermilk, shoo,_fly, shoo,|D,G:skip_to_my Lou,_my dar ling.'},
 {id:'grace',title:'Amazing Grace',by:'John Newton, lagu rakyat Amerika',birama:3,bpm:84,pola:'D-DUDU',bar:'G:. . A|G:ma . zing|G:grace, . how|C:sweet . the|G:sound . that|G:saved . a|Em:wretch . like|D:me. . .|D:. . I|G:once . was|G:lost, . but|C:now . am|G:found, . was|Em:blind, . but|D:now . I|G:see. . .|G:. . .'},
 {id:'saints',title:'When the Saints Go Marching In',by:'Lagu rakyat Amerika',birama:4,bpm:112,pola:'D-DUD-DU',bar:'G:. Oh when the|G:saints . . .|G:. go march ing|G:in, . . .|G:. oh when the|G:saints . go .|G:march . ing .|D:in, . . .|D:. oh Lord I|G:want . . to|G7:be . in that|C:num . ber .|C:. when the .|G:saints . go .|D:march . ing .|G:in. . . .|G:. . . .'},
 {id:'silent',title:'Silent Night',by:'Franz Gruber',birama:3,bpm:92,pola:'D-D-D-',bar:'G:Si . lent|G:night, . .|G:ho . ly|G:night, . .|D:all . is|D:calm, . .|G:all . is|G:bright. . .|C:Round . yon|C:vir . gin|G:mo ther and|G:child, . .|C:ho . ly|C:in fant so|G:ten der and|G:mild, . .|D:sleep . in|D:hea ven ly|G:peace, . .|G:. . .|G:sleep . in|D:hea ven ly|G:peace. . .|G:. . .'},
 {id:'lang',title:'Auld Lang Syne',by:'Robert Burns, lagu rakyat Skotlandia',birama:4,bpm:88,pola:'D-DUD-DU',bar:'G:. . . Should|G:auld ac quaint ance|D:be for got and|G:ne ver brought to|C:mind? . . Should|G:auld ac quaint ance|D:be for got, and|C,D:days of auld lang|G:syne? . . .'},
 {id:'twinkle',title:'Twinkle, Twinkle, Little Star',by:'Jane Taylor, lagu rakyat Prancis',birama:4,bpm:80,pola:'D-D-D-D-',bar:'G:Twin kle, twin kle,|C,G:lit tle star, .|C,G:how I won der|D,G:what you are. .|G,C:Up a bove the|G,D:world so high, .|G,C:like a dia mond|G,D:in the sky. .|G:Twin kle, twin kle,|C,G:lit tle star, .|C,G:how I won der|D,G:what you are. .'}];
// chords as [beat, name], each only where it changes; words as [beat, text]
export function urai(s){ const bar=s.bar.split('|').map(b=>{const i=b.indexOf(':'); return {c:b.slice(0,i).split(','),kata:b.slice(i+1).split(' ').map(w=>w==='.'?'':w.replaceAll('_',' '))}}),chord=[],n=s.birama; bar.forEach((b,i)=>b.c.forEach((c,j)=>{ if(chord.at(-1)?.[1]!==c)chord.push([i*n+Math.round(j*n/b.c.length),c]) })); return {...s,bars:bar,chord,total:bar.length*n,pakai:[...new Set(chord.map(c=>c[1]))]} }
export const LAGU=L.map(urai);
// songs for what is typed: a piece of the title or the composer, or the names of chords ("G D"), each of which the song has to use
export const kata=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
export const cariLagu=(q,chord=true)=>{ const t=kata(q),k=t.split(/[\s,]+/); return LAGU.filter(s=>kata(s.title+' '+s.by).includes(t)||chord&&k.every(c=>s.pakai.some(p=>p.toLowerCase()===c))) };
export const latihan=(pola,chord)=>urai({...pola,title:pola.nama,bpm:80,bar:Array.from({length:32},()=>chord+':'+Array(pola.birama).fill('.').join(' ')).join('|')});
export const diChord=(s,b)=>{ let i=0; while(i<s.chord.length-1&&s.chord[i+1][0]<=b+1e-6)i++; return i };
// the stroke at eighth e of a song, or null outside it
export const pukul=(s,e,C)=>{ if(e<0||e>=s.total*2)return null; const j=s.pola[e%s.pola.length],k=s.chord[diChord(s,e/2)][1],turun=j!=='U'; return {jenis:j,turun,redam:j==='X',chord:k,dari:Math.max(C[k].bas,j==='U'?2:0)} };
