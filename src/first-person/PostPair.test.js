'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

for(const hz of [30,60,144])for(const post of [0,1])for(const side of [-1,1]){
  test('Both orcs round pillar '+post+' after a sidestep '+side+' at '+hz+' Hz',()=>{
    const g=fresh();
    g.mobs=[];
    g.spawn(0,['orc','orc'],false);
    const {x,y}=g.area.posts[post];
    Object.assign(g.p,{x:x+side*.65,y:y+1.55});
    g.mobs.forEach((m,i)=>Object.assign(m,{x:x+side*(.65-i*1.3),y:y-1.5,mode:'chase'}));
    g.alert(0);
    const reached=new Set();
    for(let i=0;i<5*hz&&reached.size<2;i++){
      g.p.x=x+side*(.65-Math.min(1.3,i/hz*3));
      assert.ok(g.world.free(g.p.x,g.p.y,.29));
      g.tick(1/hz,{});
      for(const m of g.mobs){
        assert.ok(g.world.free(m.x,m.y,.35));
        if(m.wind)reached.add(m);
      }
    }
    assert.equal(reached.size,2);
  });
}
