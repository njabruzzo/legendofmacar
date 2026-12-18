'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const stamina of [21,22]){
  test((coarse?'Touch':'Keyboard')+' dragon warning at '+stamina+' stamina',async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=3;
    Object.assign(g.p,{x:32,y:5,yaw:0,stamina});
    g.timers.regen=1;
    g.guidance();
    g.tick(.02);
    frame();
    assert(g.breathDanger);
    const hint=elements.hint.innerHTML;
    assert.match(hint,/Dragon fire · Sidestep/);
    g.dodge(1,0);
    assert.equal(g.timers.evade>0,stamina===22);
    assert.equal(/dodge/i.test(hint),g.timers.evade>0);
  });
}
