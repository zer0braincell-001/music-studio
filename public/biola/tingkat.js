// How hard a melody is for a violinist, read from the fingering the app already works out:
// how high the hand has to climb, how fast the notes follow each other, and how often it holds two or more strings.
import {finger} from './rencana.js';
export const TINGKAT=['Mudah','Sedang','Sulit'];
export function ukur(notes){ const E=finger(notes.map(n=>({...n}))); if(!E.length)return null; const at=(l,p)=>l[Math.min(l.length-1,Math.floor(l.length*p))], h=E.map(e=>e.h).sort((a,b)=>a-b), g=E.slice(1).map((e,i)=>e.t-E[i].t).filter(d=>d>.02).sort((a,b)=>a-b); const n=E.length; return {tinggi:at(h,.97),cepat:g.length?1/at(g,.25):0,rangkap:E.filter(e=>e.p.length>1).length/n,akor:E.filter(e=>e.p.length>2).length/n} }
// first position, calm, one note at a time: easy. Fifth position and up, nine notes a second, or many chords: hard.
export function tingkat(notes){ const u=ukur(notes); if(!u)return 0; return u.tinggi>=9||u.cepat>=9||u.akor>=.06||u.rangkap>=.22?2:u.tinggi<=3&&u.cepat<=5.5&&u.akor<.01&&u.rangkap<.06?0:1 }
