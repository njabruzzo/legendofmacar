'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const barrel of [true,false])for(const coarse of [true,false]){
  test('Stylus look during mouse capture, barrel='+barrel+', coarse='+coarse,async()=>{
    const {game:g,listeners:l,document,elements,frame}=await boot({coarse});
    frame();
    document.pointerLockElement=elements.game;
    l.pointerlockchange();
    const pen=(type,button,buttons,clientX)=>l[type]({type,pointerId:9,pointerType:'pen',
      button,buttons,clientX,clientY:160,target:{closest:()=>null}});
    const start=g.p.yaw;
    pen('pointerdown',0,1,240);
    if(barrel)pen('pointermove',2,3,240);
    pen('pointermove',-1,barrel?3:1,290);
    frame();
    assert.ok(!g.pendingStrike&&!g.timers.swing);
    assert.notEqual(g.p.yaw,start);
    assert.equal(!!g.guarding,barrel);
    if(barrel)pen('pointermove',2,1,290);
    pen('pointerup',0,0,290);
    frame();
    assert.ok(!g.guarding&&!g.pendingStrike);
    const after=g.p.yaw;
    l.mousemove({movementX:40,movementY:0});
    assert.notEqual(g.p.yaw,after);
  });
}
