'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [key,radius] of [['orc',.61],['firegiant',1.7]])for(const hz of [30,60,144])for(const glance of [true,false]){
  test((glance?'Slide along':'Stop against')+' '+key+' at '+hz+' Hz',async()=>{
    const {game:g}=await boot();
    const chest=g.items.find(a=>a.act==='chest');
    g.s.ix=chest.ix;
    g.items=[];
    g.mobs=[{key,hp:10,x:chest.x,y:chest.y}];
    Object.assign(g.p,{x:chest.x+radius*.6+.00001,y:chest.y+radius*.8+.00001,
      yaw:glance?Math.atan2(-.9,.4):Math.atan2(-.6,.8)});
    const {x,y}=g.p;
    for(let i=0;i<hz/2;i++){
      const before={x:g.p.x,y:g.p.y};
      g.walk(1/hz,{forward:1});
      assert.ok(Math.hypot(g.p.x-chest.x,g.p.y-chest.y)>=radius);
      assert.ok(Math.hypot(g.p.x-before.x,g.p.y-before.y)<=3.62/hz+1e-8);
    }
    if(glance)assert.ok(g.p.x<x-.45);
    else{
      assert.equal(g.p.x,x);
      assert.equal(g.p.y,y);
    }
  });
}
