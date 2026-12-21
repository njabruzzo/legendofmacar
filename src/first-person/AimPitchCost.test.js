'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('Off-axis enemies skip pitch work during encounter and strike selection',async()=>{
  const {game:g}=await boot();
  g.mobs=[];
  g.spawn(0,['orc','orc','orc'],false);
  g.s.combat={round:1};
  const [left,right,behind]=g.mobs;
  const {x,y}=g.p;
  Object.assign(left,{x:x-2,y});
  Object.assign(right,{x:x+2,y});
  Object.assign(behind,{x,y:y+2});
  const pitch=g.pitchOffset.bind(g);
  let samples=0;
  g.pitchOffset=(m,d)=>{samples++;return pitch(m,d);};
  assert.equal(g.encounterTarget(),null);
  assert.equal(g.maulTarget,null);
  assert.equal(samples,0);
  g.p.yaw=Math.PI/2;
  assert.equal(g.encounterTarget(),right);
  assert.equal(samples,1);
});
