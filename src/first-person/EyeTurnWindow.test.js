'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {angle}=require('./Underworld');

for(const hz of [30,60,144])for(const tail of [0,.001]){
  test('Eye resumes its gaze turn after recovery at '+hz+' Hz, free seconds '+tail,()=>{
    const g=fresh();
    for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
    const eye=g.tyrant,dt=1/hz;
    g.s.ix=eye.ix;
    Object.assign(g.p,{x:eye.x,y:eye.y+5});
    g.alert(eye.ix);
    g.setGaze(eye,true);
    const locked=eye.gaze.yaw,start=locked-.6;
    Object.assign(eye,{yaw:start,recovery:dt-tail,cd:1});
    g.enemyStep(eye,dt);
    assert.ok(Math.abs(angle(eye.yaw-start)-7*tail)<1e-9);
    g.enemyStep(eye,dt);
    assert.ok(Math.abs(angle(eye.yaw-start)-7*(dt+tail))<1e-9);
    assert.equal(eye.gaze.yaw,locked);
  });
}
