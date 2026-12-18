'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test((coarse?'Dodge button':'Space')+' explains insufficient stamina without charging a failed dodge',async()=>{
    const {game:g,listeners,elements,frame}=await boot({coarse});
    const dodge=()=>coarse?
      listeners.click({target:{closest:()=>({dataset:{cmd:'dodge'}})},detail:1}):
      listeners.keydown({key:' ',preventDefault(){}});
    frame();
    assert.match(elements.actions.innerHTML,/aria-description="[^"]*22 stamina[^"]*backward/);
    g.p.stamina=21.9;
    dodge();
    assert.match(elements.notice.innerHTML,/Dodge requires 22 stamina/);
    assert.equal(g.p.stamina,21.9);
    assert.equal(g.timers.evade,0);
    if(!coarse)listeners.keyup({key:' '});
    g.p.stamina=22;
    dodge();
    assert.equal(g.p.stamina,0);
    assert(g.timers.evade>0);
    assert(Math.abs(g.dash.x+Math.sin(g.p.yaw))<1e-9);
    assert(Math.abs(g.dash.y-Math.cos(g.p.yaw))<1e-9);
  });
}
