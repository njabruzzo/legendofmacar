'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const guard of [false,true])for(const barrelFirst of [false,true]){
  test('Manual pen look avoids a strike, touch guard='+guard+', barrel up first='+barrelFirst,async()=>{
    const {game:g,listeners:l,frame}=await boot();
    frame();
    l.pointerlockerror();
    const pen={pointerId:1,pointerType:'pen',clientX:240,clientY:160,
      button:0,buttons:1,target:{closest:()=>null}};
    if(guard)l.pointerdown({...pen,pointerId:7,pointerType:'touch',target:{closest:()=>({dataset:{cmd:'guard'}})}});
    l.pointerdown(pen);
    l.pointermove({...pen,button:2,buttons:3});
    l.pointermove({...pen,button:barrelFirst?2:0,buttons:barrelFirst?1:2});
    l.pointerup({...pen,type:'pointerup',button:barrelFirst?0:2,buttons:0});
    frame();
    assert(!g.pendingStrike&&!g.timers.swing);
    if(guard)assert(g.guarding);
  });
}
