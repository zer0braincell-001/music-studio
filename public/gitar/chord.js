// Chords for a beginner. senar: fret per string from low E to high E, null: not played. jari: the finger on each string, 0: open.
export const CHORD={
 C:{nama:'C',arti:'C mayor',senar:[null,3,2,0,1,0],jari:[0,3,2,0,1,0]},
 G:{nama:'G',arti:'G mayor',senar:[3,2,0,0,0,3],jari:[2,1,0,0,0,3]},
 D:{nama:'D',arti:'D mayor',senar:[null,null,0,2,3,2],jari:[0,0,0,1,3,2]},
 Em:{nama:'Em',arti:'E minor',senar:[0,2,2,0,0,0],jari:[0,2,3,0,0,0]},
 Am:{nama:'Am',arti:'A minor',senar:[null,0,2,2,1,0],jari:[0,0,2,3,1,0]},
 E:{nama:'E',arti:'E mayor',senar:[0,2,2,1,0,0],jari:[0,2,3,1,0,0]},
 A:{nama:'A',arti:'A mayor',senar:[null,0,2,2,2,0],jari:[0,0,1,2,3,0]},
 Dm:{nama:'Dm',arti:'D minor',senar:[null,null,0,2,3,1],jari:[0,0,0,2,3,1]}};
export const tekan=c=>c.senar.map((fret,s)=>({s,fret,f:c.jari[s]})).filter(d=>d.fret>0);
