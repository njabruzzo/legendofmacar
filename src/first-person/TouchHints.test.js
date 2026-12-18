'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [true,false])test('Combat and exploration hints match the controls, touch='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  const hint=()=>{frame(70);return elements.hint.innerHTML;};
  g.s.steps=10;
  assert.match(hint(),coarse?/Tap a prompt/:/E  Interact/);
  for(const n of [2,3]){g.floor.lever=true;g.command('travel',n);}
  const q=g.mobs.find(m=>m.key==='spiderQueen');
  g.s.ix=q.ix;
  Object.assign(g.p,{x:q.x,y:q.y+4,yaw:0});
  g.alert(q.ix);
  assert.match(hint(),coarse?/Tap Rune/:/Q  Rune strike/);
  g.p.y=q.y+1.25;
  assert.match(hint(),coarse?/Hold Block .*tap Dodge/:/Space  Dodge/);
  if(coarse)assert.doesNotMatch(elements.actions.innerHTML,/left click|right click/);
  g.s.focus=0;
  assert.match(hint(),/restore a rune/);
});
