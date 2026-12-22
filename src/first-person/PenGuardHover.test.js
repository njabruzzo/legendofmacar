'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const barrel of [false,true])for(const end of ['pointerup','pointercancel','lost']){
  test('Hover after a pen guard tap, barrel='+barrel+', end='+end,async()=>{
    const {game:g,listeners:l,frame}=await boot();
    frame();
    const pen={pointerId:9,pointerType:'pen',button:barrel?2:0,buttons:barrel?2:1,
      clientX:210,clientY:140,target:{closest:()=>barrel?null:{dataset:{cmd:'guard'}}}};
    l.pointerdown(pen);
    if(end!=='lost')l[end]({...pen,type:end,buttons:0});
    l.pointermove({...pen,button:-1,buttons:0,clientX:215});
    frame();
    assert.equal(!!g.guarding,end==='pointerup');
    frame();
    assert.equal(!!g.guarding,false);
  });
}
