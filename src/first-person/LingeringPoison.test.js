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
for(const coarse of [false,true])test('Companion chatter cannot mask poison while guarding, touch='+coarse,async()=>{
  const {game:g,frame,elements}=await boot({coarse});
  g.tick=()=>{};
  g.s.combat={round:1};
  g.kinCue={caption:'Fendur strikes',until:g.time+2};
  g.timers.poison=2.2;
  g.guarding=true;
  frame();
  assert.match(elements.hint.innerHTML,/Guarding · Poisoned/);
  g.guarding=false;
  frame(80);
  assert.match(elements.hint.innerHTML,/Poisoned · 4 HP at risk/);
  g.timers.poison=.5;
  frame(80);
  assert.match(elements.hint.innerHTML,/Poisoned · 2 HP at risk/);
  g.timers.poison=0;
  frame(80);
  assert.match(elements.hint.innerHTML,/Fendur strikes/);
});
