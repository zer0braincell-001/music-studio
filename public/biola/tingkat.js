// How hard a melody is for a violinist, read from the fingering the app already works out:
// how high the hand has to climb, and how fast the notes follow each other.
import {finger} from './rencana.js';
export const TINGKAT=['Mudah','Sedang','Sulit'];
export function ukur(notes){ const E=finger(notes.map(n=>({...n}))); if(!E.length)return null; const at=(l,p)=>l[Math.min(l.length-1,Math.floor(l.length*p))], h=E.map(e=>e.h).sort((a,b)=>a-b), g=E.slice(1).map((e,i)=>e.t-E[i].t).filter(d=>d>.02).sort((a,b)=>a-b); return {tinggi:at(h,.97),cepat:g.length?1/at(g,.25):0} }
// first position and calm: easy. Fifth position and up, or nine notes a second: hard.
export function tingkat(notes){ const u=ukur(notes); return !u?0:u.tinggi>=9||u.cepat>=9?2:u.tinggi<=3&&u.cepat<=5.5?0:1 }
