'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

// The player parries a real Chapel of Teeth sweep, waits and counters.
// Change frame boundaries on both sides without editing either timer.
function counter(delay,step,overrun){
  const g=new Expedition(book,null,()=>.60);
  const foe=g.mobs.find(m=>m.key==='fangedSkeleton');
  g.s.ix=foe.ix;
  Object.assign(g.p,{x:foe.x,y:foe.y+1.8,yaw:0});
  function advance(seconds,dt,block=false){
    for(;seconds>1e-9;seconds-=dt)g.tick(Math.min(seconds,dt),{block});
  }
  for(let i=0;i<60&&!foe.wind;i++)g.tick(.02);
  assert(foe.wind>.15);
  advance(foe.wind-.15,.02);
  advance(foe.wind-.01,.02,true);
  g.tick(foe.wind+overrun,{block:true});
  assert.equal(foe.outcome,'parry');
  advance(delay-overrun,.02);
  g.command('attack');
  assert.equal(g.pendingStrike?.target,foe);
  advance(.2,step);
  return [foe.max-foe.hp,g.s.kills];
}
for(const dt of [.02,1/60,1/120])for(const overrun of [0,.009]){
  assert.deepEqual(counter(.846,dt,overrun),[18,1],'Impact during the opening earns double damage');
  assert.deepEqual(counter(.862,dt,overrun),[9,0],'Late counter must not kill after recovery');
  assert.deepEqual(counter(.850,dt,overrun),[9,0],'The opening closes at exact expiry');
}
