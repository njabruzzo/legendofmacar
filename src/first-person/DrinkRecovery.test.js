'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const first of ['potion','ale'])test('Respect shared drink recovery after '+first,async()=>{
  const {game:g,listeners,elements,frame}=await boot({coarse:first==='ale'});
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  const key=key=>listeners.keydown({key,preventDefault(){}});
  frame();
  g.s.party[0].hp=1;
  g.rng=()=>0;
  click('pack');click(first);
  const remaining=g.s.bag.potion,hp=g.s.party[0].hp;
  assert(hp>1&&g.timers.brew>0);
  key('4');
  assert.match(elements.notice.innerHTML,/before drinking again/);
  assert.equal(g.s.bag.potion,remaining);
  assert.equal(g.s.party[0].hp,hp);
  click('pack');
  g.timers.brew=.301;
  click('close');click('pack');
  frame(50);
  assert.equal(g.timers.brew,.301);
  assert.match(elements.modal.innerHTML,/0\.4 s of play remaining/);
  assert.match(elements.modal.innerHTML,/Resume play before drinking again/);
  for(const cmd of ['ale','potion'])
    assert.match(elements.modal.innerHTML,new RegExp('data-cmd="'+cmd+'"[^>]*disabled'));
  click('close');
  for(let n=0;n<33;n++)frame(50);
  click('pack');
  assert.doesNotMatch(elements.modal.innerHTML,/of play remaining/);
  assert.doesNotMatch(elements.modal.innerHTML,/data-cmd="potion"[^>]*disabled/);
  click('potion');
  assert.equal(g.s.bag.potion,remaining-1);
  assert(g.s.party[0].hp>hp);
});
