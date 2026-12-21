'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const hz of [30,60,144])test('Pursuit around the pillar and candelabrum at '+hz+' Hz',()=>{
  const g=fresh();
  g.mobs=[];
  g.spawn(0,['orc'],false);
  const [orc]=g.mobs;
  const {x,y}=g.area.posts[0];
  Object.assign(g.p,{x:x+.65,y:y+2});
  Object.assign(orc,{x:x+.65,y:y-1.5,mode:'chase'});
  g.alert(0);
  assert.ok(g.world.clear(orc,g.p));
  for(let i=0;i<4*hz&&!orc.wind;i++){
    const prev={x:orc.x,y:orc.y};
    g.tick(1/hz,{});
    assert(g.world.free(orc.x,orc.y,.35));
    assert(Math.hypot(orc.x-prev.x,orc.y-prev.y)<=1.88/hz+1e-9);
  }
  assert.ok(orc.wind>0);
  assert.ok(g.world.clear(orc,g.p));
});
