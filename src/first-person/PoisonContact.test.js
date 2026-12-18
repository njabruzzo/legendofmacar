'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const shield of [0,1]){
  test('Poison tick identifies the cause of lost HP, touch='+coarse+', shield='+shield,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    frame();
    const hp=g.s.party[0].hp;
    g.timers.shield=shield;
    g.timers.poison=2.01;
    frame(20);
    assert.equal(g.s.party[0].hp,hp-2);
    assert.match(elements.notice.innerHTML,/Poison · −2 HP/);
    assert.equal(elements.notice.innerHTML.split('−2 HP').length,2);
    g.timers.poison=.01;
    frame(20);
    assert.equal(g.timers.poison,0);
    assert.equal(g.s.party[0].hp,hp-4);
    assert.match(elements.notice.innerHTML,/Poison · −2 HP/);
  });
}

test('A simultaneous hit keeps the combined damage total',async()=>{
  const {game:g,frame,elements}=await boot();
  frame();
  const hp=g.s.party[0].hp;
  const walk=g.walk.bind(g);
  g.walk=(...args)=>{
    walk(...args);
    g.wound(0,3);
    g.walk=walk;
  };
  g.timers.poison=.01;
  frame(20);
  assert.equal(g.s.party[0].hp,hp-5);
  assert.match(elements.notice.innerHTML,/Includes poison · −5 HP/);
});
