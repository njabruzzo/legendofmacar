'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Find a pursuer outside the reticle, touch='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  g.tick=()=>{};
  g.mobs=[];
  g.spawn(0,['orc','orc'],false);
  const [near,far]=g.mobs;
  const {x,y}=g.p;
  Object.assign(near,{mode:'chase',x:x-2,y});
  Object.assign(far,{mode:'chase',x:x+3,y});
  g.s.combat={round:1};
  const hint=()=>{frame(90);return elements.hint.innerHTML;};
  assert.match(hint(),/Turn left/);
  near.mode='idle';
  assert.match(hint(),/Turn right/);
  Object.assign(far,{x,y:y+1.5});
  assert.match(hint(),/Turn around/);
  far.wind=.4;far.attack='Sweep';far.duration=.58;far.aim=0;
  assert.doesNotMatch(hint(),/Turn around/);
  assert.match(elements.focus.innerHTML,/Behind/);
  far.wind=0;
  g.world.clear=()=>false;
  assert.doesNotMatch(hint(),/Turn around/);
});