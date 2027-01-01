'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const guardFirst of [false,true])for(const end of ['pointerout','lostpointercapture'])for(const held of [1,2,4]){
  test('Mouse chord keeps only button mask '+held+' on '+end+', guard first='+guardFirst,async()=>{
    const {game:g,listeners,frame}=await boot();
    frame();
    const mouse={pointerType:'mouse',pointerId:6,clientX:700,clientY:200,
      target:{closest:()=>({dataset:{cmd:'attack'}})}};
    listeners.pointerdown({...mouse,type:'pointerdown',button:guardFirst?2:0,buttons:guardFirst?2:1});
    listeners.pointermove({...mouse,type:'pointermove',button:guardFirst?0:2,buttons:3});
    frame(50);
    listeners[end]({...mouse,type:end,button:-1,buttons:held});
    for(let i=0;i<24;i++)frame(50);
    assert.equal(g.guarding,held===2);
    if(held!==1)assert.ok(!g.pendingStrike&&!g.timers.swing);
    else assert.ok(g.pendingStrike||g.timers.swing);
    listeners.pointerup({...mouse,type:'pointerup',button:held===2?2:held===4?1:0,buttons:0});
  });
}

test('Guard-first Strike leaves touch camera control with the original finger',async()=>{
  const {game:g,listeners:l,frame}=await boot({audio:{innerWidth:844,innerHeight:390}});
  frame();
  let attacking=false;
  const tick=g.tick.bind(g);
  g.tick=(dt,input)=>{attacking=!!input.attack;return tick(dt,input);};
  const finger={pointerType:'touch',pointerId:7,button:0,buttons:1,
    clientX:700,clientY:180,target:{closest:()=>null}};
  const mouse={pointerType:'mouse',pointerId:1,clientX:710,clientY:200,
    target:{closest:()=>({dataset:{cmd:'attack'}})}};
  l.pointerdown({...finger,type:'pointerdown'});
  l.pointerdown({...mouse,type:'pointerdown',button:2,buttons:2});
  l.pointermove({...mouse,type:'pointermove',button:0,buttons:3});
  l.pointermove({...mouse,type:'pointermove',button:2,buttons:1});
  frame(50);
  assert.ok(attacking);
  l.pointerup({...mouse,type:'pointerup',button:0,buttons:0});
  frame(50);
  assert.ok(!attacking);
  const yaw=g.p.yaw;
  l.pointermove({...finger,type:'pointermove',button:-1,clientX:640});
  assert.notEqual(g.p.yaw,yaw);
  l.pointerup({...finger,type:'pointerup',buttons:0,clientX:640});
});
