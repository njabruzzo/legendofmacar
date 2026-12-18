'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const timer of ['swing','evade','stun']){
  test((coarse?'Rune button':'Q')+' explains '+timer+' without spending focus',async()=>{
    const {game:g,listeners,elements,frame}=await boot({coarse});
    const cast=()=>coarse?
      listeners.click({target:{closest:()=>({dataset:{cmd:'power',arg:'0'}})},detail:1}):
      listeners.keydown({key:'q',preventDefault(){}});
    frame();
    const focus=g.s.focus;
    g.timers[timer]=.32;
    cast();
    assert.match(elements.notice.innerHTML,/Wait 0\.4 s before casting/);
    assert.equal(g.s.focus,focus);
    assert.equal(g.timers[timer],.32);
    if(!coarse)listeners.keyup({key:'q'});
    for(let i=0;i<10;i++)frame(50);
    cast();
    assert.match(elements.notice.innerHTML,/Aim at an enemy/);
    assert.equal(g.s.focus,focus);
  });
}

test('Overlapping delays use the longest wait and held attacks stay quiet',async()=>{
  const {game:g}=await boot();
  Object.assign(g.timers,{swing:.25,evade:.19,stun:.53});
  g.command('attack');
  assert.equal(g.message,'');
  g.command('power',0);
  assert.match(g.message,/Wait 0\.6 s before casting/);
});
