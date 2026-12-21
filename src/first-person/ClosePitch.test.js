'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Close aim follows a pitch correction and reversal, touch='+coarse,async()=>{
  const {game:g,frame,elements,listeners}=await boot({coarse,audio:{innerWidth:900,innerHeight:600}});
  g.tick=()=>{};
  g.mobs=[];
  g.spawn(0,['rat'],false);
  const [rat]=g.mobs;
  g.s.combat={round:1};
  Object.assign(rat,{x:g.p.x,y:g.p.y-1.4,mode:'chase'});
  const send=(type,y)=>listeners[type]({type,pointerType:coarse?'touch':'mouse',pointerId:1,
    button:0,buttons:1,clientX:740,clientY:y,target:{closest:()=>null}});
  frame(90);
  assert.match(elements.hint.innerHTML,/Aim down/);
  send('pointerdown',250);
  send('pointermove',coarse?345:485);
  frame(8);
  assert.equal(g.maulTarget,rat);
  assert.equal(elements.reticle.className,'inrange');
  assert.doesNotMatch(elements.hint.innerHTML,/Aim down/);
  send('pointermove',250);
  frame(8);
  assert.equal(g.maulTarget,null);
  assert.equal(elements.reticle.className,'hostile');
  assert.match(elements.hint.innerHTML,/Aim down/);
});
