'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const side of [-1,1])for(const start of [.6,.96]){
  test('Swipe across the edge of a maul strike from '+side*start,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse:true,audio:{innerWidth:1000,innerHeight:600}});
    g.tick=()=>{};
    g.mobs=[];
    g.spawn(0,['orc'],false);
    g.s.combat={round:1};
    Object.assign(g.p,{x:32,y:58,yaw:start*side,pitch:0});
    Object.assign(g.mobs[0],{mode:'chase',x:32,y:55.5});
    frame(90);
    const send=(type,x)=>listeners[type]({type,pointerType:'touch',pointerId:1,button:0,
      buttons:1,clientX:x,clientY:100,target:{closest:()=>null}});
    send('pointerdown',750);
    function swipe(yaw){
      send('pointermove',750+(yaw-start)*side/.0058);
      frame(8);
    }
    if(start===.96)swipe(.6);
    assert.match(elements.hint.innerHTML,/Tap Strike/);
    swipe(.96);
    assert.equal(g.maulTarget,null);
    assert.match(elements.hint.innerHTML,side>0?/Turn left/:/Turn right/);
    swipe(.6);
    assert.match(elements.hint.innerHTML,/Tap Strike/);
    swipe(-.6);
    assert.match(elements.hint.innerHTML,side>0?/↗/:/↖/);
    swipe(.2);
    assert.equal(elements.reticle.className,'inrange');
    assert.equal(g.maulTarget,g.mobs[0]);
  });
}
