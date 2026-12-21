'use strict';
const assert=require('node:assert/strict');
const {pose,timing,forearm,gripAnatomy}=require('./Maul');
let count=0;
for(const rite of [false,true])for(const quiet of [false,true])
for(let i=0;i<=100;i++){
  const t=i/100;
  for(const state of [{remaining:timing.duration*t},{blocking:t},
    {remaining:timing.duration*t,blocking:.5},{digging:timing.dig*t},
    {casting:true,remaining:timing.cast*t}]){
    const rig=pose({...state,rite,quiet,walk:.8,sway:-.7,time:1.2});
    for(let index=0;index<2;index++){
      const hand=rig.grips[index],left=index===0,mirror=left?1:-1;
      const {elbow,length}=forearm(hand,left);
      const {wrist,heel,fingers}=gripAnatomy(rig,index);
      const x=wrist[0]*mirror,y=wrist[1],c=Math.cos(rig.angle),s=Math.sin(rig.angle);
      const dx=x*c-y*s,dy=x*s+y*c;
      assert(Math.abs(dx-36*(elbow.x-hand.x)/length)<1e-8);
      assert(Math.abs(dy-36*(elbow.y-hand.y)/length)<1e-8);
      assert(Math.abs(Math.hypot(...wrist)-36)<1e-8);
      assert(Math.abs((heel[1][0]+heel[2][0])/2-wrist[0])<1e-8);
      assert(Math.abs((heel[1][1]+heel[2][1])/2-wrist[1])<1e-8);
      assert.equal(fingers.length,4);
      for(const pad of fingers){
        assert(pad.some(v=>v[0]<-12)&&pad.some(v=>v[0]>12),'Finger must span the shaft');
        assert(pad.every(v=>v.every(Number.isFinite)));
      }
      assert(fingers[1][4][0]>fingers[3][4][0],'Little finger must be shorter');
      count+=15;
    }
  }
}
console.log(count+' grip anatomy geometry assertions passed');
