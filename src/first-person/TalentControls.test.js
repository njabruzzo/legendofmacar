'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Talent training shows the correct control and rank, touch='+coarse,async()=>{
    const {game:g,elements,listeners,frame}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    g.s.lv=5;
    frame(100);
    assert.match(elements.quest.innerHTML,coarse?/2 talent points · Tap to train/:/2 talent points · L/);
    if(coarse)click('hero','0');
    else listeners.keydown({key:'l',preventDefault(){}});
    const label=()=>elements.modal.innerHTML.match(/data-arg="vigor" aria-label="([^"]+)"/)[1];
    assert.match(label(),/Iron lungs · 0\/3 · \+6 max HP/);
    click('train','vigor');
    assert.match(label(),/Iron lungs · 1\/3/);
    click('close');
    g.s.combat={round:1};
    click('hero','0');
    assert.match(elements.modal.innerHTML,/Train after combat/);
    assert.doesNotMatch(elements.modal.innerHTML,/>Train</);
    assert.equal(g.points,1);
  });
}