'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Stamina never advertises a strike or dodge too early, touch='+coarse,async()=>{
  const {game:g,frame,elements,listeners}=await boot({coarse});
  g.tick=()=>{};
  for(const amount of [8.99,9,21.99,22,100]){
    g.p.stamina=amount;
    frame(80);
    assert.equal(elements.energy.style.width,Math.floor(amount)+'%');
    assert.equal(elements.energy.ariaValueNow,String(Math.floor(amount)));
  }
  assert.match(elements.party.innerHTML,/role="meter" aria-label="Stamina"/);
  listeners.keydown({key:'h',preventDefault(){}});
  assert.match(elements.modal.innerHTML,/9 for Strike and 22 for Dodge/);
});