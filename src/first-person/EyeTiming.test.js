'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const timer of ['swing','evade','stun',null]){
  test((coarse?'Touch':'Keyboard')+' Eye opening during '+(timer||'ready stance'),async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
    const m=g.tyrant;
    Object.assign(m,{x:g.p.x,y:g.p.y-4,mode:'chase'});
    g.s.combat={round:1};
    g.setGaze(m,false);
    if(timer)g.timers[timer]=.3;
    frame();
    const hint=elements.hint.innerHTML;
    assert.match(hint,/Eye shut/);
    const focus=g.s.focus;
    g.command('power',0);
    if(timer){
      assert.equal(g.s.focus,focus);
      assert.doesNotMatch(hint,/Cast now/);
    }else{
      assert.equal(g.s.focus,focus-1);
      assert.match(hint,/Cast now/);
    }
  });
}
