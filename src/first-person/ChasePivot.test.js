'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {angle}=require('./Underworld');

for(const mode of ['idle','return'])for(const hits of [0,1,4])for(const hz of [30,60,120])test('Goblin alerted from '+mode+' after '+hits+' prior attacks pivots before pursuing behind it at '+hz+' Hz',()=>{
  const g=fresh(),m=g.mobs.find(m=>m.key==='goblin');
  g.mobs=[m];
  Object.assign(m,{mode,hits,yaw:Math.PI,travelled:0,cd:2});
  Object.assign(g.p,{x:m.x,y:m.y-4});
  const start=m.y;
  for(let frame=0;frame<hz;frame++){
    const yaw=m.yaw;
    g.enemyStep(m,1/hz);
    assert.ok(Math.abs(angle(m.yaw-yaw))<=7/hz+1e-8);
    if(!frame)assert.equal(m.travelled,0);
    if(m.walking)assert.ok(m.moveForward>=-1e-8);
  }
  assert.ok(m.y<start-.5);
});