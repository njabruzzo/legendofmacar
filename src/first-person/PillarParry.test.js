'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const hz of [30,60,144])for(const side of [-1,1]){
  test('Parried orc steps around the open shoulder at '+hz+' Hz, side='+side,()=>{
    const g=fresh();
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const [m]=g.mobs,{x,y}=g.area.posts[1];
    Object.assign(g.p,{x:x+.90*side,y:y+1.65,yaw:0});
    Object.assign(m,{x:g.p.x,y,sx:g.p.x,sy:y,yaw:Math.PI});
    g.alert(0);
    m.cd=0;
    g.enemyStep(m,.01);
    for(let i=0;i<hz*2&&m.wind;i++)g.tick(1/hz,{block:m.wind<.14});
    assert.equal(m.outcome,'parry');
    const start=m.x;
    for(let i=0;i<1.6*hz;i++){
      const {x,y,stagger}=m;
      g.tick(1/hz,{});
      assert.ok(g.world.free(m.x,m.y,.35));
      assert.ok(Math.hypot(m.x-x,m.y-y)<=Math.max(0,1/hz-stagger)*1.88+1e-8);
    }
    assert.ok(side*(m.x-start)>.35);
  });
}
