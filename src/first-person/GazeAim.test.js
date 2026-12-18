'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('The Eye only prompts a shot with a target, coarse='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
  const eye=g.tyrant;
  g.s.ix=eye.ix;
  g.mobs=[eye];
  Object.assign(g.p,{x:eye.x,y:eye.y+5,yaw:0});
  g.alert(eye.ix);
  frame(75);
  const hint=()=>elements.hint.innerHTML;
  assert.match(hint(),/Magic blocked/);
  g.setGaze(eye,false);
  frame(9);
  assert.match(hint(),/Eye shut · Cast now/);
  assert.doesNotMatch(elements.game.className,/suppressed/);
  g.p.yaw=Math.PI;
  frame(9);
  assert.equal(g.aim(g.runeReach,.35),null);
  assert.match(hint(),/↓ Aim at the Eye/);
  assert.doesNotMatch(hint(),/Cast now/);
  g.p.yaw=0;
  frame(9);
  assert.match(hint(),/Eye shut · Cast now/);
  g.setGaze(eye,true);
  frame(9);
  assert.match(hint(),/Magic blocked/);
  assert.match(elements.game.className,/suppressed/);
});
