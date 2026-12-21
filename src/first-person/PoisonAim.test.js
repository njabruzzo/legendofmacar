'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const side of [-1,1])for(const distance of [1.8,2.5]){
  test('Keep the poison warning and clear the reticle on the first swipe frame '+side+' at '+distance+' m',async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse:true,audio:{innerWidth:1000,innerHeight:600}});
    g.tick=()=>{};
    g.timers.poison=3;
    g.mobs=[];
    g.spawn(0,['orc'],false);
    g.s.combat={round:1};
    Object.assign(g.p,{x:32,y:58,yaw:.34*side,pitch:0});
    Object.assign(g.mobs[0],{mode:'chase',x:32,y:58-distance});
    frame(90);
    assert.equal(elements.reticle.className,'inrange');
    const send=(type,x)=>listeners[type]({type,pointerType:'touch',pointerId:1,button:0,
      buttons:1,clientX:x,clientY:100,target:{closest:()=>null}});
    send('pointerdown',750);
    send('pointermove',750+100*side);
    frame(8);
    assert.equal(g.maulTarget,null);
    assert.equal(elements.reticle.className,'');
    assert.match(elements.hint.innerHTML,/Poisoned · 4 HP at risk/);
    send('pointermove',750);
    frame(8);
    assert.match(elements.hint.innerHTML,/Poisoned · 4 HP at risk/);
    assert.equal(g.maulTarget,g.mobs[0]);
    assert.equal(elements.reticle.className,'inrange');
  });
}
