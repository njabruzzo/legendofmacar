'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const cmd of ['attack','guard','look','lock']){
  test('Stylus eraser cannot trigger '+cmd,async()=>{
    const {game:g,listeners:l,frame}=await boot();
    frame();
    let locks=0;
    g.toggleLock=()=>locks++;
    const pen={pointerType:'pen',pointerId:5,button:5,buttons:32,clientX:200,clientY:120,
      target:{closest:()=>cmd==='look'?null:{dataset:{cmd}}}};
    const {yaw,stamina}=g.p;
    l.pointerdown(pen);
    l.pointermove({...pen,button:-1,clientX:250});
    frame();
    assert.equal(locks,0);
    assert.equal(g.p.yaw,yaw);
    assert.equal(g.p.stamina,stamina);
    assert(!g.guarding&&!g.pendingStrike);
    if(cmd==='lock'){
      l.pointerdown({...pen,button:2,buttons:2});
      assert.equal(locks,0);
      l.pointerdown({...pen,button:0,buttons:1});
      assert.equal(locks,1);
    }
  });
}
