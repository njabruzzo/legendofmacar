'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const hz of [30,60,144])for(const axis of ['x','y'])for(const sign of [-1,1]){
  test('Orc clears a visible pillar edge at '+hz+' Hz, '+axis+sign,()=>{
    const g=fresh();
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const [orc]=g.mobs;
    // Approach from the hall, away from the northern candelabrum.
    const post=g.area.posts[1];
    const across=axis==='x'?'y':'x';
    Object.assign(orc,{[axis]:post[axis]-1.5,[across]:post[across]+sign*.65,mode:'chase'});
    Object.assign(g.p,{[axis]:post[axis]+(axis==='x'?2:1.55),[across]:orc[across]});
    g.alert(0);
    assert(g.world.free(g.p.x,g.p.y,.29)&&g.world.clear(orc,g.p));
    for(let i=0;i<2*hz&&!orc.wind;i++){
      const {x,y}=orc;
      g.tick(1/hz,{});
      assert(g.world.free(orc.x,orc.y,.35));
      assert(Math.hypot(orc.x-x,orc.y-y)<=1.88/hz+1e-9);
    }
    assert.ok(orc.wind>0,'visible player remains out of reach');
  });
}
