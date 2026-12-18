'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {angle}=require('./Underworld');

for(const hz of [30,60,120]){
  test('An idle patrol turns before walking back at '+hz+' Hz',()=>{
    const g=fresh();
    const m=g.mobs.find(m=>m.key==='goblin');
    g.mobs=[m];
    Object.assign(g.p,{x:m.x,y:m.y+12});
    Object.assign(m,{yaw:0,phase:0,travelled:0});
    const {x,y}=m;
    for(let frame=0;frame<hz*2;frame++){
      const before=m.yaw;
      g.time=frame/hz;
      g.enemyStep(m,1/hz);
      assert.equal(m.mode,'idle');
      assert(Math.abs(angle(m.yaw-before))<=4/hz+1e-8);
      if(!frame){
        assert.equal(m.x,x);
        assert.equal(m.y,y);
        assert.equal(m.travelled,0);
      }
      if(m.walking)assert(m.moveForward>=-1e-8);
    }
    assert(m.travelled>.25);
    assert(m.y>y);
  });
}
