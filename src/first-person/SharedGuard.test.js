'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const rightFirst of [true,false])test('Mouse chord preserves touch Block, right released first='+rightFirst,async()=>{
  const {game:g,listeners:l,frame}=await boot();
  frame();
  const mouse={pointerId:1,pointerType:'mouse',clientX:240,clientY:160,
    button:0,buttons:1,target:{closest:()=>null}};
  const thumb={...mouse,pointerType:'touch',pointerId:7,target:{closest:()=>({dataset:{cmd:'guard'}})}};
  l.pointerdown(thumb);
  l.pointerdown(mouse);
  l.pointermove({...mouse,button:2,buttons:3});
  l.pointermove({...mouse,button:rightFirst?2:0,buttons:rightFirst?1:2});
  l.pointerup({...mouse,type:'pointerup',button:rightFirst?0:2,buttons:0});
  frame();
  frame();
  assert(!g.pendingStrike&&!g.timers.swing);
  assert(g.guarding);
  l.pointerup({...thumb,type:'pointerup',buttons:0});
  frame();
  assert(!g.guarding);
});
