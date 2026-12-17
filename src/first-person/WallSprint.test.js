'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const hz of [30,60,120]){
  test('Sprinting into a solid entrance wall lets stamina recover at '+hz+' Hz',()=>{
    const g=fresh();
    g.p.yaw=Math.PI;
    const dt=1/hz;
    for(let i=0;i<hz*2;i++)g.tick(dt,{forward:1});
    const {x,y}=g.p;
    g.p.stamina=50;
    g.timers.regen=.25;
    for(let i=0;i<hz;i++)g.tick(dt,{forward:1,run:true});
    assert.equal(g.p.x,x);
    assert.equal(g.p.y,y);
    assert.equal(g.running,false);
    assert(g.p.stamina>60);
    const recovered=g.p.stamina;
    g.p.yaw=0;
    g.tick(dt,{forward:1,run:true});
    assert(g.running&&g.p.stamina<recovered&&g.p.y<y);
  });
}

test('Sliding along the wall still costs sprint stamina',()=>{
  const g=fresh();
  g.p.yaw=Math.PI;
  for(let i=0;i<120;i++)g.tick(1/60,{forward:1});
  const {x,y,stamina}=g.p;
  g.tick(1/60,{forward:1,side:1,run:true});
  assert.equal(g.p.y,y);
  assert(g.p.x<x&&g.running);
  assert(Math.abs(stamina-g.p.stamina-17/60)<1e-8);
});
