'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const hz of [30,50,60,90,120,144,240])test('Guard break starts on impact at '+hz+' Hz',()=>{
  for(const ranged of [false,true]){
    const g=fresh(),contact=.005;
    g.mobs=[];
    g.guarding=true;g.p.yaw=0;g.p.stamina=9;g.roll=()=>1;
    if(ranged){
      g.shots=[{x:g.p.x,y:g.p.y-.52-5.5*contact,z:1,vx:0,vy:5.5,life:1,
        owner:{key:'goblinShaman',damage:'1d6',name:'Shaman'}}];
    }else{
      g.spawn(0,['orc'],false);
      g.alert(0);
      Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-1.5,mode:'chase',wind:contact,
        attack:'Sweep',casting:false,aim:Math.PI});
    }
    const until=time=>{
      while(time-g.time>1e-10)g.tick(Math.min(1/hz,.02,time-g.time),{block:true});
    };
    until(.1);
    assert(Math.abs(g.s.stunSeconds-.465)<1e-9,String(g.s.stunSeconds));
    until(.5649);
    assert(g.strikeDelay>0);
    until(.565);
    assert.equal(g.strikeDelay,0);
    assert.equal(g.s.stunSeconds,undefined);
  }
});
