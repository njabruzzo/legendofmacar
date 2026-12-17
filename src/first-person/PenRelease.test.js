'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const cmd of ['guard','attack','look'])test('Pen hover ends a lost '+cmd+' release',async()=>{
  const {game:g,listeners:l,frame}=await boot();
  frame();
  const pen={pointerType:'pen',pointerId:5,button:0,buttons:1,clientX:200,clientY:120,
    target:{closest:()=>cmd==='look'?null:{dataset:{cmd}}}};
  l.pointerdown(pen);
  const yaw=g.p.yaw;
  l.pointermove({...pen,clientX:230});
  frame();
  if(cmd==='guard')assert(g.guarding);
  if(cmd==='attack')assert(g.pendingStrike);
  if(cmd==='look')assert.notEqual(g.p.yaw,yaw);
  const released=g.p.yaw;
  l.pointermove({...pen,clientX:260,buttons:0,button:-1});
  assert.equal(g.p.yaw,released);
  for(let i=0;i<35;i++)frame();
  assert(!g.guarding&&!g.pendingStrike&&!g.timers.swing);
});

test('Lost pen contact cancels its guard tap without cancelling keyboard guard',async()=>{
  for(const keyboard of [false,true]){
    const {game:g,listeners:l,frame}=await boot();
    frame();
    const pen={pointerType:'pen',pointerId:5,button:0,buttons:1,
      target:{closest:()=>({dataset:{cmd:'guard'}})}};
    l.pointerdown(pen);
    if(keyboard){
      l.keydown({key:'2',preventDefault(){}});
      l.keyup({key:'2'});
    }
    l.pointermove({...pen,button:-1,buttons:0});
    frame();
    assert.equal(!!g.guarding,keyboard);
  }
});
