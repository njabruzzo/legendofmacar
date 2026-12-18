'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('Stone prayer saves the rune and recovery time when no one needs healing',async()=>{
  const {game:g}=await boot();
  g.s.party[4].up=true;
  const focus=g.s.focus;
  g.command('power',4);
  assert.equal(g.s.focus,focus);
  assert.equal(g.timers.swing,0);
  assert.match(g.message,/full health/);
  g.s.party[0].hp--;
  g.command('power',4);
  assert.equal(g.s.focus,focus-1);
  assert.equal(g.s.party[0].hp,g.s.party[0].max);
});

for(const coarse of [false,true]){
  test((coarse?'Touch':'Keyboard')+' prayer stays available for a fallen brother',async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    const key=key=>listeners.keydown({key,preventDefault(){}});
    g.s.party[4].up=true;
    const focus=g.s.focus;
    click('powers');
    assert.match(elements.modal.innerHTML,/Company at full health/);
    if(coarse)click('power','4');else key('5');
    assert(!elements.modal.open);
    assert.equal(g.s.focus,focus);
    assert.match(elements.notice.innerHTML,/No rune spent/);
    Object.assign(g.s.party[2],{up:true,hp:0});
    click('powers');
    assert.doesNotMatch(elements.modal.innerHTML,/Company at full health/);
    if(coarse)click('power','4');else key('5');
    assert(!elements.modal.open);
    assert(g.s.party[2].hp>0);
    assert.equal(g.s.focus,focus-1);
  });
}
