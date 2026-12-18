'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {angle}=require('./Underworld');

for(const hz of [30,60,120]){
  test('A retreating goblin turns toward home before stepping at '+hz+' Hz',()=>{
    const g=fresh(),m=g.mobs.find(m=>m.key==='goblin');
    g.mobs=[m];
    Object.assign(g.p,{x:m.x,y:m.y-20});
    Object.assign(m,{mode:'return',yaw:0,phase:0,travelled:0,y:m.sy-1});
    const {x,y}=m;
    for(let frame=0;frame<hz;frame++){
      const before=m.yaw;
      g.time=frame/hz;
      g.enemyStep(m,1/hz);
      assert(Math.abs(angle(m.yaw-before))<=4/hz+1e-8);
      if(!frame){
        assert.equal(m.x,x);
        assert.equal(m.y,y);
        assert.equal(m.travelled,0);
      }
      if(m.walking)assert(m.moveForward>=-1e-8);
    }
    assert(m.travelled>.3);
    assert(m.y>y);
  });
}
