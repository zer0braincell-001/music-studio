// Where the guitar is seen from. tegak: the neck stands like a chord diagram; mata: the eyes of the player; depan: a teacher sitting opposite.
import * as THREE from 'three';
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
export const VIEWS={
 tegak:{pos:v(.085,.50,.150),at:v(.030,0,.078),up:v(0,0,-1),fov:36,land:{fov:27}},
 mata:{pos:v(-.36,.20,.30),at:v(.010,0,.120),up:v(-.4,1,0),fov:32,land:{pos:v(-.300,.205,.235),at:v(.012,0,.128),fov:33}},
 depan:{pos:v(.05,.95,.26),at:v(.035,0,.335),up:v(-1,0,0),fov:33,land:{fov:27}},
 luas:{pos:v(.05,.95,.12),at:v(.035,0,.196),up:v(-1,0,0),fov:33},
 petik:{pos:v(.16,.55,.36),at:v(-.01,0,.53),up:v(-1,0,0),fov:32}};
