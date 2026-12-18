'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const ms of [20,20.001,40.001,60.1,100.001,140.001,150]){
  test('A '+ms+' ms frame keeps the patrol stride through rendering',async()=>{
    const {game:g,frame}=await boot();
    frame();
    const m=g.mobs.find(actor=>actor.key==='goblin');
    g.mobs=[m];
    Object.assign(g.p,{x:m.x,y:m.y+12});
    Object.assign(m,{yaw:Math.PI,phase:0,travelled:0});
    const tick=g.tick.bind(g),steps=[];
    g.tick=(dt,input)=>{steps.push(dt);tick(dt,input);};
    frame(ms);
    assert(m.travelled>0);
    assert(m.walking,'Final step erased the walking pose');
    assert(m.moveForward>.99);
    assert.equal(steps.length,Math.ceil(ms/20));
    assert(steps.every(dt=>dt>0&&dt<=.02));
    assert(Math.abs(steps.reduce((a,b)=>a+b,0)-ms/1000)<1e-10);
  });
}
