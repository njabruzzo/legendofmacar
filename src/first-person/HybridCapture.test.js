'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const stick of [false,true]){
  test('Captured mouse leaves touch '+(stick?'movement':'look')+' independent, coarse='+coarse,async()=>{
    const {game:g,listeners:l,document,elements,frame}=await boot({coarse,audio:{innerWidth:844,innerHeight:390}});
    frame();
    document.pointerLockElement=elements.game;
    l.pointerlockchange();
    const {y,yaw}=g.p;
    const touch=(type,x,cy,t)=>l[type]({type,pointerType:'touch',pointerId:8,isPrimary:true,
      button:0,clientX:x,clientY:cy,timeStamp:t,target:{closest:()=>null}});
    touch('pointerdown',stick?120:600,280,151);
    touch('pointermove',stick?120:650,230,165);
    frame();
    assert.ok(!g.pendingStrike&&!g.timers.swing);
    if(stick)assert.ok(g.p.y<y);
    else assert.ok(g.p.yaw>yaw);
    touch('pointerup',stick?120:650,230,201);
    l.pointerdown({pointerType:'mouse',pointerId:1,button:0,buttons:1,target:{closest:()=>null}});
    assert.ok(g.pendingStrike);
  });
}
