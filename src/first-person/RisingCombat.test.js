'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const hz of [30,60,120])test('Pordum waits for his visible fighting pose at '+hz+' Hz',()=>{
  const g=fresh();
  g.rng=()=>.95;
  g.command('use');
  assert.equal(g.revivals.length,1);
  g.mobs=[];
  g.spawn(0,['goblin'],false);
  g.alert(0);
  const m=g.mobs[0];
  Object.assign(m,{x:g.p.x,y:g.p.y-1.6,sx:g.p.x,sy:g.p.y-1.6,hp:100,max:100,cd:10});
  for(let i=0;i<hz*1.4;i++){
    g.tick(1/hz);
    assert(!g.company[0]?.wind,'Hidden actor began winding up during the rise');
    assert.equal(m.hp,100);
  }
  assert.equal(g.revivals.length,0);
  g.tick(1/hz);
  assert(g.company[0].wind>0);
  for(let i=0;i<hz*.6;i++)g.tick(1/hz);
  assert(m.hp<100);
});
