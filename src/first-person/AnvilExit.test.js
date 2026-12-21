'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Dragon lane avoids the Holy Anvil, touch='+coarse,async()=>{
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
  const items=g.items;
  g.items=items.filter(a=>a!==anvil);
  frame(8);
  assert.match(elements.hint.innerHTML,/Sidestep or dodge/);
  g.items=items;
  frame(8);
  assert.match(elements.hint.innerHTML,/Sidestep →/);
  for(let i=0;i<15;i++)g.slide(g.p,-.1,0,.29,true);
  assert.equal(g.breathDanger,false);
});
