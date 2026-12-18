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

test('The last dodge segment crosses a body before normal collision resumes',()=>{
  for(const hz of [30,50,60,90,120,144,240]){
    const g=fresh(),x=g.p.x;
    const foe={key:'goblin',x:x+2.85,y:g.p.y,hp:1};
    g.mobs=[foe];
    g.enemyStep=()=>{};
    g.dodge(1,0);
    for(let i=0;i/hz<.30;i++)g.tick(Math.min(1/hz,.30-i/hz),{side:1});
    assert(Math.abs(g.p.x-x-2.7)<1e-8,hz+' Hz dodge distance '+(g.p.x-x));
    g.tick(1/hz,{side:-1});
    assert(g.p.x<x+2.7,'can step out of the landing overlap');
  }
});
