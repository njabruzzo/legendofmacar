'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [cmd,timer,label] of [['power','swing','Rune'],['potion','brew','Drink']]){
  test(label+' drops its countdown on the first usable frame',async()=>{
    const {game:g,elements,frame}=await boot();
    frame();
    const attrs=new Map();
    const button={setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k)};
    elements.actions.querySelector=s=>s==='[data-cmd="'+cmd+'"]'?button:null;
    g.timers[timer]=.09;
    frame(80);
    assert.equal(attrs.get('data-wait'),'0.1');
    frame(9);
    assert.equal(attrs.get('data-wait'),'0.1');
    frame(1);
    assert.equal(g.timers[timer],0);
    assert.equal(attrs.has('data-wait'),false);
    assert.equal(attrs.get('aria-label'),label);
  });
}
