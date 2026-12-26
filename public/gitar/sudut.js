// Where the guitar is seen from. tegak: the neck stands like a chord diagram; depan: both hands, from the front. lebar: how many metres must fit across, whatever the shape of the picture; sempit: for a picture that is not much wider than tall, where the body falls outside so the hands stay large.
import * as THREE from 'three';
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
export const VIEWS={
 tegak:{pos:v(.085,.50,.150),at:v(.030,0,.078),up:v(0,0,-1),fov:36,land:{fov:27}},
 depan:{pos:v(.05,.95,.26),at:v(.035,0,.335),up:v(-1,0,0),fov:22,lebar:.80,land:{fov:27},sempit:{pos:v(.05,.95,.255),at:v(.03,0,.325),lebar:.74}}};
