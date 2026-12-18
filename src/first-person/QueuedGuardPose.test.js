'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {pose}=require('./Maul');

for(const timer of ['swing','stun','evade'])for(const forward of [0,1]){
  test('Queued maul guard follows '+timer+' expiry while moving='+!!forward,()=>{
    for(const hz of [30,60,120]){
      const g=fresh();
      g.timers[timer]=.023;
      for(let i=0;i<hz/10;i++)g.tick(1/hz,{block:true,forward});
      const expected=(.1-.023)/.12;
      assert(Math.abs(g.guardPose-expected)<1e-9,hz+' Hz guard '+g.guardPose);
      for(const quiet of [false,true]){
        const sample=blocking=>pose({blocking,quiet});
        const actual=sample(g.guardPose),target=sample(expected);
        for(let i=0;i<2;i++){
          const a=actual.grips[i],b=target.grips[i];
          assert(Math.hypot(a.x-b.x,a.y-b.y)<1e-7);
        }
      }
    }
  });
}