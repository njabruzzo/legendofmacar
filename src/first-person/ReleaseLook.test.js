'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const pointerType of ['mouse','touch','pen']){
  test(pointerType+' manual look uses the release position when a move is missing',async()=>{
    const {game:g,listeners:l}=await boot({audio:{innerWidth:1000,innerHeight:600}});
    l.pointerlockerror({});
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
    send('pointerup',703,234);
    assert.equal(g.timers.swing,0);
    const turned=g.p.yaw;
    send('pointerdown',700,230);
    send('pointercancel',840,230);
    assert.equal(g.p.yaw,turned);
    assert.equal(g.timers.swing,0);

    send('pointerdown',700,230);
    send('pointerup',702,231);
    assert(g.pendingStrike);
    assert(g.p.stamina<stamina);
  });
}

for(const pointerType of ['touch','pen'])test(pointerType+' look keeps its original tap behavior during a late mouse lock error',async()=>{
  const {game:g,listeners:l}=await boot({audio:{innerWidth:1000,innerHeight:600}});
  const send=type=>l[type]({type,pointerType,pointerId:3,button:0,buttons:type==='pointerup'?0:1,
    clientX:750,clientY:210,target:{closest:()=>null}});
  send('pointerdown');
  l.pointerlockerror({});
  send('pointerup');
  assert(!g.pendingStrike);
  send('pointerdown');
  send('pointerup');
  assert(g.pendingStrike,'next manual-look tap still attacks');
});
