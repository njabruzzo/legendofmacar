'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Dodge returns to close combat advice on the first ready frame, touch='+coarse,async()=>{
  const {game:g,elements,frame,listeners}=await boot({coarse});
  g.mobs=[];
  g.spawn(0,['orc'],false);
  Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-4.6,mode:'chase',cd:5});
  g.s.combat={round:1};
  g.dodge(0,1);
  frame(70);
  frame(130);frame(130);
  assert(!g.canDodge);
  assert.match(elements.hint.innerHTML,/Step clear/);
  frame(16);
  assert(g.canDodge);
  assert.match(elements.hint.innerHTML,/Dodge/);
  const stamina=g.p.stamina;
  if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'dodge'}})},detail:1});
  else listeners.keydown({key:' ',preventDefault(){}});
  assert.equal(g.p.stamina,stamina-22);
  assert(!g.canDodge);
  assert.match(elements.hint.innerHTML,/Step clear/);
});
