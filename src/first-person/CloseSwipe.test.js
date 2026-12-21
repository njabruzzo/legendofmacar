'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const side of [-1,1])for(const [distance,edge] of [[1.8,false],[2.5,false],[2.5,true]]){
  test('Clear the close reticle on the first swipe frame '+side+' at '+distance+' m, edge='+edge,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse:true,audio:{innerWidth:1000,innerHeight:600}});
    g.tick=()=>{};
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
    if(edge){
      // Move from just outside Rune aim to just outside close acquisition.
      send('pointermove',750+28*side);
      frame(8);
      assert.equal(elements.reticle.className,'inrange');
      send('pointermove',750+29*side);
      frame(8);
      assert.equal(elements.reticle.className,'');
      return;
    }
    send('pointermove',750+100*side);
    frame(8);
    assert.equal(g.maulTarget,null);
    assert.equal(elements.reticle.className,'');
    assert.match(elements.hint.innerHTML,side>0?/Turn left/:/Turn right/);
    send('pointermove',750);
    frame(8);
    assert.equal(g.maulTarget,g.mobs[0]);
    assert.equal(elements.reticle.className,'inrange');
  });
}
