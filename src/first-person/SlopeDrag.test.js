'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const sneak of [true,false])for(const overshoot of [true,false]){
  test('Uphill aim updates during a vertical swipe, sneak='+sneak+', overshoot='+overshoot,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse:true,audio:{innerWidth:1000,innerHeight:600}});
    g.tick=()=>{};
    g.mobs=[];
    g.spawn(0,['orc'],false);
    g.s.combat={round:1};
    g.sneak=sneak;
    Object.assign(g.p,{x:32,y:58,yaw:.34,pitch:-1});
    Object.assign(g.mobs[0],{mode:'chase',x:32,y:53});
    frame(90);
    assert.match(elements.hint.innerHTML,/Aim up/);
    const send=(type,y)=>listeners[type]({type,pointerType:'touch',pointerId:1,button:0,
      buttons:1,clientX:750,clientY:y,target:{closest:()=>null}});
    send('pointerdown',350);
    send('pointermove',overshoot?50:150);
    frame(8);
    assert.equal(g.p.yaw,.34);
    if(overshoot)assert.match(elements.hint.innerHTML,/Aim down/);
    else{
      assert.equal(g.runeTarget(),g.mobs[0]);
      assert.equal(elements.reticle.className,'hostile');
      assert.match(elements.hint.innerHTML,/Tap Rune/);
      send('pointermove',350);
      frame(8);
      assert.equal(g.runeTarget(),null);
      assert.equal(elements.reticle.className,'');
      assert.match(elements.hint.innerHTML,/Aim up/);
    }
  });
}
