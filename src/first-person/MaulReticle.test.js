'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test((coarse?'Touch':'Mouse')+' maul reticle waits for vertical aim on a rat',async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['rat'],false);
    const rat=g.mobs[0];
    Object.assign(rat,{x:g.p.x,y:g.p.y-1.4});
    frame();
    assert.equal(g.aim(3,.36,true),rat);
    assert.equal(g.aim(2.78,.63),null);
    assert.equal(elements.reticle.className,'hostile');
    g.command('lock');
    for(let i=0;i<5;i++)frame(50);
    assert.equal(g.locked,rat);
    assert.equal(elements.reticle.className,'inrange');
    g.command('attack');
    assert.equal(g.pendingStrike.target,rat);
  });
}
