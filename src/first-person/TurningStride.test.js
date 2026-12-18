'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const turn of [-1,1])for(const side of [0,1])for(const guard of [false,true]){
  test('Turning stride follows an arc, turn='+turn+' side='+side+' queued guard='+guard,()=>{
    for(const hz of [30,50,60,90,120,144,240]){
      const g=fresh(),{x,y,yaw}=g.p,rate=turn*2.14;
      if(guard)g.timers.swing=.017;
      const input={turn,forward:1,side,block:guard};
      for(let i=0;i/hz<.1;i++)g.tick(Math.min(1/hz,.1-i/hz),input);
      let expectedX=x,expectedY=y;
      for(const [start,end,speed] of guard?[[0,.017,3.62],[.017,.1,1.8]]:[[0,.1,3.62]]){
        const a=yaw+rate*start+Math.atan2(side,1),b=a+rate*(end-start);
        expectedX+=speed*(Math.cos(a)-Math.cos(b))/rate;
        expectedY+=speed*(Math.sin(a)-Math.sin(b))/rate;
      }
      const drift=Math.hypot(g.p.x-expectedX,g.p.y-expectedY);
      assert(drift<1e-9,hz+' Hz drift '+drift+' m');
    }
  });
}
