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

for(const cmd of ['guard','attack','look','barrel'])test('Pen releases '+cmd+' while another button stays down',async()=>{
  const {game:g,listeners:l,frame}=await boot();
  frame();
  const barrel=cmd==='barrel';
  const pen={pointerType:'pen',pointerId:7,button:barrel?2:0,buttons:barrel?2:1,clientX:240,clientY:160,
    target:{closest:()=>barrel||cmd==='look'?null:{dataset:{cmd}}}};
  l.pointerdown(pen);
  l.pointermove({...pen,button:barrel?0:2,buttons:3});
  frame();
  if(barrel||cmd==='guard')assert(g.guarding);
  if(cmd==='attack')assert(g.pendingStrike);
  const yaw=g.p.yaw;
  l.pointermove({...pen,buttons:barrel?1:2});
  l.pointermove({...pen,buttons:barrel?1:2,button:-1,clientX:320});
  for(let i=0;i<35;i++)frame();
  assert.equal(g.p.yaw,yaw);
  if(cmd==='look'){
    // Only a barrel pressed during look still owns Block after the tip lifts.
    assert(g.guarding);
    l.pointerup({...pen,type:'pointerup',button:2,buttons:0});
    frame();
  }
  assert(!g.guarding&&!g.pendingStrike&&!g.timers.swing);
});

for(const button of [0,-1])test('Pen tip lift with barrel held, button='+button,async()=>{
  const {game:g,listeners:l,frame}=await boot();
  frame();
  const pen={pointerType:'pen',pointerId:7,button:0,buttons:1,clientX:240,clientY:160,
    target:{closest:()=>null}};
  const yaw=g.p.yaw;
  l.pointerdown(pen);
  l.pointermove({...pen,button:2,buttons:3});
  l.pointermove({...pen,button,buttons:2,clientX:290});
  if(button===0)assert.notEqual(g.p.yaw,yaw);
  else assert.equal(g.p.yaw,yaw);
  const end=g.p.yaw;
  l.pointermove({...pen,button:-1,buttons:2,clientX:330});
  l.pointerup({...pen,type:'pointerup',button:2,buttons:0,clientX:340});
  assert.equal(g.p.yaw,end);
  assert(!g.pendingStrike);
});
