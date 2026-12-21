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

for(const coarse of [false,true])for(const side of [-1,1]){
  test('A tracked flanker must enter the maul arc before Strike, touch='+coarse+', side='+side,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    g.tick=()=>{};
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const [foe]=g.mobs;
    Object.assign(foe,{x:g.p.x,y:g.p.y-2,mode:'chase'});
    g.s.combat={round:1};
    g.toggleLock();
    assert.equal(g.locked,foe);
    Object.assign(foe,{x:g.p.x+side*2,y:g.p.y});
    frame(90);
    assert.equal(g.maulTarget,null);
    assert.match(elements.hint.innerHTML,/Tracking · Wait to strike/);
    Object.assign(foe,{wind:.4,attack:'Sweep',duration:.58,aim:-side*Math.PI/2});
    frame(90);
    assert.match(elements.focus.innerHTML,/Sweep · Dodge/);
    assert.equal(elements.hint.innerHTML,'Dodge');
    foe.wind=0;
    for(let i=0;i<15;i++)g.track(.02);
    frame(90);
    assert.equal(g.maulTarget,foe);
    assert.doesNotMatch(elements.hint.innerHTML,/Wait to strike/);
    g.command('attack');
    assert.equal(g.pendingStrike.target,foe);
  });
}
