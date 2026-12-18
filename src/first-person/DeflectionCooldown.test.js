'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const poison of [0,.01])test('Deflection cooldown follows bolt contact with poison timer '+poison,()=>{
  for(const steps of [[.02],[.003,.017]]){
    const g=fresh();
    g.mobs=[];g.spawn(0,['goblinShaman'],false);g.alert(0);
    g.p.yaw=0;g.timers.poison=poison;
    const [owner]=g.mobs,{x,y}=g.p;
    Object.assign(owner,{x,y:y-3,sx:x,sy:y-3,cd:1});
    g.shots=[{x,y:y-.52-5.5*.003,z:1,vx:0,vy:5.5,life:1,owner}];
    for(const dt of steps)g.tick(dt,{block:true});
    assert.equal(g.shots.length,0);
    assert(Math.abs(owner.cd-2.583)<1e-9,'Cooldown '+owner.cd);
  }
});
