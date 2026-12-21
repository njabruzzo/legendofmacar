'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const close of [false,true]){
  test('Tracking updates on the first aligned frame, melee='+close+', touch='+coarse,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const [foe]=g.mobs;
    const {x,y}=g.p;
    Object.assign(foe,{x,y:y-(close?2:5),mode:'chase'});
    g.s.combat={round:1};
    g.toggleLock();
    assert.equal(g.locked,foe);
    // Advance the real tracking controller without advancing enemy AI.
    g.tick=()=>{};
    Object.assign(foe,{x:x+(close?1.6:2.5),y:y-(close?1.2:5)});
    frame(90);
    const waiting=close?/Wait to strike/:/Wait to cast/;
    if(!close)assert.match(elements.hint.innerHTML,waiting);
    assert.equal(elements.reticle.className,'hostile');
    const yaw=g.p.yaw;
    for(let i=0;i<4;i++){
      g.track(.008);
      frame(8);
      if((close?g.maulTarget:g.aim(g.runeReach))===foe)break;
    }
    assert.equal(close?g.maulTarget:g.aim(g.runeReach),foe);
    assert.doesNotMatch(elements.hint.innerHTML,waiting);
    if(close)assert.equal(elements.reticle.className,'inrange');
    g.p.yaw=yaw;
    frame(8);
    if(!close)assert.match(elements.hint.innerHTML,waiting);
    assert.equal(elements.reticle.className,'hostile');
  });
}
