'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const range of [14,15]){
  test((coarse?'Touch':'Keyboard')+' rune guidance agrees with casting at '+range+' metres',async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const m=g.mobs[0];
    Object.assign(m,{x:g.p.x,y:g.p.y-range,mode:'chase'});
    g.s.combat={round:1};
    frame();
    assert.equal(g.aim(16,.28),m);
    const focus=g.s.focus;
    g.command('power',0);
    if(range>14){
      assert.equal(g.s.focus,focus);
      assert.match(g.message,/within 14 metres/);
      assert.match(elements.hint.innerHTML,/Move within 14 m/);
      assert.doesNotMatch(elements.hint.innerHTML,/Tap Rune|Q  Rune strike/);
    }else{
      assert.equal(g.s.focus,focus-1);
      assert.match(elements.hint.innerHTML,coarse?/Tap Rune/:/Q  Rune strike/);
    }
  });
}
