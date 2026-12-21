'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const hz of [30,60,144])for(const glance of [true,false]){
  test((glance?'Slide along':'Stop against')+' a solid chest at '+hz+' Hz',async()=>{
    const {game:g}=await boot();
    const chest=g.items.find(a=>a.act==='chest');
    g.s.ix=chest.ix;
    g.mobs=[];
    Object.assign(g.p,{x:chest.x+.30601,y:chest.y+.40801,
      yaw:glance?Math.atan2(-.9,.4):Math.atan2(-.6,.8)});
    const {x,y}=g.p;
    assert.equal(g.nearby(),chest);
    for(let i=0;i<hz/2;i++){
      const before={x:g.p.x,y:g.p.y};
      g.tick(1/hz,{forward:1});
      assert.ok(Math.hypot(g.p.x-chest.x,g.p.y-chest.y)>=.51);
      assert.ok(Math.hypot(g.p.x-before.x,g.p.y-before.y)<=3.62/hz+1e-8);
    }
    if(glance)assert.ok(g.p.x<x-.8);
    else{
      assert.equal(g.p.x,x);
      assert.equal(g.p.y,y);
      assert.equal(g.nearby(),chest);
    }
  });
}
