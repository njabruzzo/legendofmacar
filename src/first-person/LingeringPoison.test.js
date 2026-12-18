'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Lingering poison warns after combat until camp or expiry, touch='+coarse,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    g.mobs=[];
    frame();
    g.timers.poison=2.15;
    frame(100);
    assert.match(elements.hint.innerHTML,/Poisoned · 4 HP at risk · .*camp/i);
    frame(100);
    assert.match(elements.hint.innerHTML,/Poisoned · 2 HP at risk/);
    g.command('camp');
    frame(100);
    assert.doesNotMatch(elements.hint.innerHTML,/Poisoned/);
    g.timers.poison=.01;
    frame(100);
    assert.doesNotMatch(elements.hint.innerHTML,/Poisoned/);
  });
}