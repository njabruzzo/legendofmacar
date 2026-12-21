'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

function step(hz,split,ally){
  const g=fresh();
  g.mobs=[];
  g.spawn(0,['orc'],false);
  g.s.scout=ally;
  g.s.party[ally].up=true;
  Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-4,cd:5,mode:'chase'});
  g.s.combat={round:1,kin:[0,5,5,5,5]};
  g.scoutStep(0);
  const a=g.company.find(m=>m.ally===ally);
  const dt=1/hz;
  Object.assign(a,{x:g.p.x,y:g.p.y,travelled:0,recovery:dt-.001,aim:1.1,yaw:.3});
  for(const seconds of split?[dt-.001,.001]:[dt]){
    g.scoutStep(seconds);
    g.kinStep(seconds);
  }
  assert.equal(a.recovery,0);
  return {travelled:a.travelled,yaw:a.yaw,forward:a.moveForward,side:a.moveSide};
}
for(const hz of [30,60,144])for(const ally of [1,2,3,4]){
  test('Brother '+ally+' resumes formation after recovery at '+hz+' Hz',()=>{
    const split=step(hz,true,ally);
    assert.ok(Math.abs(split.travelled-.0073)<1e-9);
    const whole=step(hz,false,ally);
    for(const key of Object.keys(split))assert.ok(Math.abs(whole[key]-split[key])<1e-9,key);
  });
}
