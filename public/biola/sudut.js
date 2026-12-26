// The three camera angles, each with a tall and a wide framing.
// Always four strings, G to E. In a wide picture the violin lies across it and the four strings come down from above, over the left hand; a stroke of colour leads on to the finger.
import * as THREE from 'three';
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const up=v(-.62,.78,-.23), up2=v(-.76,.64,.11), across=v(-1,0,0);
const wall=(d,o={})=>({wall:true,o:v(-.02,.125,.055),d,x:v(.12,0,-1),speed:.13,gap:.036,wide:.029,...o}), over=o=>({o:v(-.060,.014,.062),d:v(-1,.10,0),x:v(0,0,-1),gap:.034,wide:.027,speed:.11,len:.6,...o});
export const VIEWS={
 atas:{run:{tilt:.12},pos:v(.075,1.23,.62),at:v(.075,0,.070),up:v(0,1,0),land:{pos:v(.09,.64,.185),at:v(-.030,0,.185),fov:37,up:across,run:over()}},
 mata:{run:{tilt:.30,speed:.20},pos:v(.030,.30,.52),at:v(.022,.0,.020),fov:45,land:{pos:v(.115,.385,.215),at:v(-.034,0,.125),fov:35,up:across,run:over({speed:.075})}},
 samping:{title:.10,run:wall(up),light:{dir:v(.30,1,-.62),k:.95},pos:v(1.20,.60,-.20),at:v(.190,.010,.225),fov:35,up,land:{pos:v(1.10,.20,-.10),at:v(.215,-.006,.222),fov:29,up:up2,run:wall(up2,{o:v(-.01,.088,.095),gap:.046,wide:.037,speed:.15})}}};
