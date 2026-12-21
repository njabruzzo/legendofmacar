'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const button of [0,-1])test('Left drag ends with middle button held, button='+button,async()=>{
  const {game:g,listeners:l,frame}=await boot();
  frame();
  const mouse={pointerType:'mouse',pointerId:1,button:0,buttons:1,clientX:240,clientY:160,
    target:{closest:()=>null}};
  const yaw=g.p.yaw;
  l.pointerdown(mouse);
  l.pointermove({...mouse,button:1,buttons:5});
  l.pointermove({...mouse,button,buttons:4,clientX:290});
  if(button===0)assert.notEqual(g.p.yaw,yaw);
  else assert.equal(g.p.yaw,yaw);
  const end=g.p.yaw;
  l.pointermove({...mouse,button:-1,buttons:4,clientX:330});
  l.pointerup({...mouse,type:'pointerup',button:1,buttons:0,clientX:340});
  assert.equal(g.p.yaw,end);
  assert(!g.pendingStrike);
});
