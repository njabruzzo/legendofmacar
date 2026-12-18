'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const pointerType of ['mouse','pen','touch']){
  for(const cmd of ['guard','attack','look'])test(pointerType+' starts fresh after a missing '+cmd+' release',async()=>{
    const {game:g,listeners:l,frame}=await boot({audio:{innerWidth:800,innerHeight:600}});
    frame();
    const contact={pointerType,isPrimary:pointerType!=='touch',pointerId:7,button:0,buttons:1,clientX:740,clientY:70,
      target:{closest:()=>cmd==='look'?null:{dataset:{cmd}}}};
    l.pointerdown(contact);
    frame();
    const yaw=g.p.yaw;
    // The browser reused this pointer without a release or hover event.
    l.pointerdown({...contact,clientX:550,target:{closest:()=>null}});
    l.pointermove({...contact,clientX:550,movementX:0,movementY:0});
    for(let i=0;i<35;i++)frame();
    assert.equal(g.p.yaw,yaw);
    assert(!g.guarding&&!g.pendingStrike&&!g.timers.swing);
  });
}
