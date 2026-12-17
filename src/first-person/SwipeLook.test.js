'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const pointerType of ['touch','pen']){
  test(pointerType+' unlocked look uses the release position when a move is missing',async()=>{
    const {game:g,listeners:l}=await boot({audio:{innerWidth:1000,innerHeight:600}});

    const send=(type,x,y)=>l[type]({
      type,pointerType,pointerId:1,button:0,buttons:type==='pointerup'?0:1,
      clientX:x,clientY:y,target:{closest:()=>null}
    });
    const {yaw,stamina}=g.p;
    send('pointerdown',700,230);
    send('pointerup',840,230);
    assert.equal(g.p.stamina,stamina);
    assert.equal(g.timers.swing,0);
    assert.notEqual(g.p.yaw,yaw);

    send('pointerdown',700,230);
    send('pointermove',703,230);
    const partial=g.p.yaw;
    send('pointerup',715,234);
    assert.notEqual(g.p.yaw,partial);
    assert.equal(g.timers.swing,0);
    const turned=g.p.yaw;
    send('pointerdown',700,230);
    send('pointercancel',840,230);
    assert.equal(g.p.yaw,turned);
    assert.equal(g.timers.swing,0);

    send('pointerdown',700,230);
    send('pointerup',702,231);
    assert.equal(g.timers.swing,0);
    assert.equal(g.p.yaw,turned);
    assert.equal(g.p.stamina,stamina);
  });
}
