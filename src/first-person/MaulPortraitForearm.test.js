'use strict';
const assert=require('node:assert/strict');
const {pose,timing,forearm,forearmMesh}=require('./Maul');
const unproject=(p,z)=>[(p.x-640)*z/900,(p.y-480)*z/900,z];
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
// The portrait canvas crops its leftmost 256 authored units (125%
// viewport width). Include the sleeve surface, not just the elbow joint.
let cases=0;
for(const rite of [0,.5,1])for(const quiet of [false,true])
for(const blocking of [0,.25,.5,.75,1])for(const walk of [-1,1])
for(const sway of [-1,1])for(let i=0;i<=30;i++){
  const t=i/30;
  for(const input of [{remaining:timing.duration*t},{digging:timing.dig*t},
    {casting:true,remaining:timing.cast*t}]){
    const rig=pose({...input,rite,quiet,blocking,walk,sway,time:t*6.3});
    rig.grips.forEach((hand,j)=>{
      const left=j===0,{elbow}=forearm(hand,left);
      const shoulder=unproject({x:left?450:1240,y:1080},1);
      const wrist=unproject(hand,1.3),joint=unproject(elbow,elbow.z);
      assert(Math.abs(distance(shoulder,joint)-.62)<1e-8,'Upper bone length');
      assert(Math.abs(distance(wrist,joint)-.58)<1e-8,'Lower bone length');
      const sx=(left?450:1240)-hand.x,sy=1080-hand.y;
      const dx=elbow.x-hand.x,dy=elbow.y-hand.y;
      const bend=(left?-1:1)*(dx*sy-dy*sx)/(sx*sx+sy*sy);
      assert(bend>=0&&bend<.35,'Natural outward elbow bend');
      assert((left?dx<0:dx>0)&&dy>0&&elbow.y<960,'Keep elbow below grip');
      for(const ring of forearmMesh(hand,elbow).rings)for(const [x,y,z] of ring){
        const px=640+900*x/z;
        assert(px>=258&&px<=1278,'Padded forearm crosses the portrait lateral crop');
      }
      cases++;
    });
  }
}
console.log(cases+' portrait forearm clearance and fixed-length cases passed');
