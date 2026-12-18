'use strict';
const assert=require('node:assert/strict');
const {pose,timing,forearm}=require('./Maul');
let cases=0;
for(const quiet of [false,true])for(const rite of [false,true])
for(let i=0;i<=100;i++){
  const t=i/100;
  for(const input of [{remaining:timing.duration*t},{blocking:t},
    {remaining:timing.duration*t,blocking:.5},{digging:timing.dig*t},
    {casting:true,remaining:timing.cast*t}]){
    const rig=pose({...input,quiet,rite,time:t,walk:.8,sway:-.7});
    for(let j=0;j<2;j++){
      const left=j===0,side=left?-1:1,hand=rig.grips[j],{elbow,length,angle}=forearm(hand,left);
      const sx=(left?450:1240)-hand.x,sy=1080-hand.y;
      const dx=elbow.x-hand.x,dy=elbow.y-hand.y,rr=sx*sx+sy*sy;
      const bend=side*(dx*sy-dy*sx)/rr;
      const upper=Math.hypot(sx-dx,sy-dy);
      assert([dx,dy,length,angle,upper].every(Number.isFinite));
      assert(Math.abs((dx*sx+dy*sy)/rr-.47)<1e-8,'Elbow follows anchored limb axis');
      assert(bend>=.07-1e-8&&bend<=.24+1e-8,'Elbow stays on its own side');
      assert(length/upper>.88&&length/upper<.94,'Avoid projected forearm-to-upper-arm stretch');
      assert(Math.abs(length-Math.hypot(dx,dy))<1e-8);
      assert(Math.abs(angle-Math.atan2(-dx,dy))<1e-8);
      cases++;
    }
  }
}
console.log(cases+' proportional projected elbow cases passed');
