'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const hz of [30,50,60,120,144])for(const run of [false,true]){
  test('Held movement resumes at dodge expiry at '+hz+' Hz, sprint='+run,()=>{
    const g=fresh();
    g.mobs=[];
    const {x,y}=g.p;
    g.dodge(1,0);
    const frames=Math.ceil(.35*hz);
    for(let i=0;i<frames;i++)g.tick(1/hz,{forward:1,run});
    const walking=frames/hz-.27;
    assert.ok(Math.abs(g.p.x-x-2.7)<1e-7);
    assert.ok(Math.abs(y-g.p.y-walking*(run?6.55:3.62))<1e-7);
    assert.ok(Math.abs(g.p.stamina-(78-(run?17*walking:0)))<1e-7);
  });
}