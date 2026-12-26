// The three camera angles, each with a tall and a wide framing.
import * as THREE from 'three';
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const up=v(-.62,.78,-.23), up2=v(-.05,1,.13), wall={o:v(-.02,.125,.055),d:up,x:v(.12,.0,-1)}; // beside the player the runway stands behind the left hand and faces the camera
export const VIEWS={
 atas:{run:{tilt:.12},pos:v(.075,1.23,.62),at:v(.075,0,.070),up:v(0,1,0),land:{pos:v(.10,1.02,.60),at:v(.10,0,.085),fov:36}},
 mata:{run:{tilt:.30,speed:.20},pos:v(.030,.30,.52),at:v(.022,.0,.020),fov:45,land:{pos:v(.05,.34,.66),at:v(.05,.02,.02),fov:36}},
 samping:{title:.10,run:{...wall,speed:.13,gap:.036,wide:.029},light:{dir:v(.30,1,-.62),k:.95},pos:v(1.26,.70,-.25),at:v(.200,-.030,.235),fov:37,up,land:{pos:v(.95,.57,-.28),at:v(.23,.045,.29),fov:34,up:up2,run:{o:v(-.02,.125,.055),d:up2,x:v(.12,0,-1),speed:.13,gap:.036,wide:.029}}}};
