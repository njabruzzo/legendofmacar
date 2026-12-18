'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const hz of [30,50,60,90,120,144,240])test('A second bolt sees the stamina left by the first at '+hz+' Hz',()=>{
  for(const stamina of [10,11,20]){
    const g=fresh();
    g.mobs=[];g.p.yaw=0;g.guarding=true;g.p.stamina=stamina;
    g.s.focus=0;g.timers.parry=0;
    g.shots=[.002,.014].map(at=>({
      x:g.p.x,y:g.p.y-.52-5.5*at,z:1,vx:0,vy:5.5,life:1,
      owner:{key:'goblinShaman',damage:'1d6',name:'Shaman'}
    }));
    g.roll=()=>1;
    for(let i=0;i<10&&g.shots.length;i++)g.tick(Math.min(1/hz,.02),{block:true});
    assert.equal(g.shots.length,0);
    assert.equal(g.s.focus,stamina===20?2:1);
    assert.equal(g.timers.stun>0,stamina===11);
    assert.equal(g.guarding,false);
  }
});
