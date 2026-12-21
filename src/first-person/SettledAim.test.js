'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const axis of ['yaw','pitch'])test('A settled '+axis+' correction checks Rune alignment once',async()=>{
  const {game:g,frame,elements}=await boot();
  g.mobs=[];
  g.spawn(0,['orc'],false);
  const foe=g.mobs[0];
  Object.assign(foe,{x:g.p.x,y:g.p.y-5,mode:'chase'});
  g.s.combat={round:1};
  g.tick=()=>{};
  frame(90);
  const aligned=g.runeAligned.bind(g);
  let calls=0;
  g.runeAligned=(...args)=>{calls++;return aligned(...args);};
  g.p[axis]+=.05;
  for(let i=0;i<5;i++)frame(8);
  assert.equal(calls,1);
  assert.equal(elements.reticle.className,'hostile');
  // A new look must still invalidate the cached alignment before the HUD tick.
  g.p[axis]=1;
  frame(8);
  assert.equal(calls,2);
  assert.equal(elements.reticle.className,'');
});
