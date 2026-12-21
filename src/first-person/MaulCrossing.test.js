'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [true,false])test('Unlocked reticle follows maul reach between HUD updates, touch='+coarse,async()=>{
  const {game:g,frame,elements}=await boot({coarse});
  g.tick=()=>{};
  g.mobs=[];
  g.spawn(0,['orc'],false);
  const [orc]=g.mobs;
  Object.assign(orc,{x:g.p.x,y:g.p.y-2.81,mode:'chase'});
  g.s.combat={round:1};
  frame(90);
  assert.equal(elements.reticle.className,'hostile');
  orc.y=g.p.y-2.75;
  frame(8);
  assert.equal(g.maulTarget,orc);
  assert.equal(elements.reticle.className,'inrange');
  assert.doesNotMatch(elements.hint.innerHTML,/Rune to strike at range/);
  orc.y=g.p.y-2.81;
  frame(8);
  assert.equal(g.maulTarget,null);
  assert.equal(elements.reticle.className,'hostile');
  Object.assign(orc,{y:g.p.y-2,wind:.4,attack:'Sweep',duration:.58,aim:Math.PI});
  frame(8);
  assert.match(elements.focus.innerHTML,/Sweep/);
});
