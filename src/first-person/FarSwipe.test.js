'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const distance of [14.2,15,16])for(const side of [-1,1]){
  test('A distant orc leaves and returns to the sight on a swipe '+distance+' m, side '+side,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse:true,audio:{innerWidth:1000,innerHeight:600}});
    g.tick=()=>{};
    g.mobs=[];
    g.spawn(0,['orc'],false);
    g.s.combat={round:1};
    Object.assign(g.p,{x:32,y:58,yaw:0,pitch:0});
    Object.assign(g.mobs[0],{mode:'chase',x:32,y:58-distance});
    frame(90);
    assert.equal(elements.reticle.className,'hostile');
    const send=(type,x)=>listeners[type]({type,pointerType:'touch',pointerId:1,button:0,
      buttons:1,clientX:x,clientY:100,target:{closest:()=>null}});
    send('pointerdown',750);
    send('pointermove',750+54*side);
    frame(8);
    assert.equal(g.encounterTarget(),null);
    assert.equal(elements.reticle.className,'');
    assert.doesNotMatch(elements.hint.innerHTML,/Move within 14/);
    send('pointermove',750);
    frame(8);
    assert.equal(g.encounterTarget(),g.mobs[0]);
    assert.equal(elements.reticle.className,'hostile');
    assert.match(elements.hint.innerHTML,/Move within 14/);
    assert.equal(g.runeTarget(),null);
  });
}
