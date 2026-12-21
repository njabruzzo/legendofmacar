'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const end of ['pointerout','lostpointercapture'])for(const held of [1,2,4]){
  test('Mouse chord keeps only button mask '+held+' on '+end,async()=>{
    const {game:g,listeners,frame}=await boot();
    frame();
    const mouse={pointerType:'mouse',pointerId:6,clientX:700,clientY:200,
      target:{closest:()=>({dataset:{cmd:'attack'}})}};
    listeners.pointerdown({...mouse,type:'pointerdown',button:0,buttons:1});
    listeners.pointermove({...mouse,type:'pointermove',button:2,buttons:3});
    frame(50);
    listeners[end]({...mouse,type:end,button:-1,buttons:held});
    for(let i=0;i<24;i++)frame(50);
    assert.equal(g.guarding,held===2);
    if(held!==1)assert.ok(!g.pendingStrike&&!g.timers.swing);
    else assert.ok(g.pendingStrike||g.timers.swing);
    listeners.pointerup({...mouse,type:'pointerup',button:held===2?2:held===4?1:0,buttons:0});
  });
}
