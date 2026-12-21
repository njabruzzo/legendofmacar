'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Dragon lane tracks moving blockers, touch='+coarse,async()=>{
  const {game:g,frame,elements}=await boot({coarse});
  for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=3;
  const anvil=g.items.find(a=>a.act==='anvil');
  Object.assign(g.p,{x:anvil.x-.65,y:anvil.y,yaw:Math.PI});
  Object.assign(g.dragon,{x:g.p.x,y:g.p.y+5});
  g.alert(3);
  g.tick=()=>{};
  frame(80);
  assert.ok(g.breathDanger);
  assert.match(elements.hint.innerHTML,/Sidestep →/);
  const hound=g.mobs.find(m=>m.key==='hellHound');
  Object.assign(hound,{x:g.p.x-1,y:g.p.y});
  frame(8);
  assert.doesNotMatch(elements.hint.innerHTML,/[↑↓←→]/);
  hound.y+=2;
  frame(8);
  assert.match(elements.hint.innerHTML,/Sidestep →/);
  hound.y=g.p.y;
  hound.hp=0;
  frame(8);
  assert.match(elements.hint.innerHTML,/Sidestep →/);
});
