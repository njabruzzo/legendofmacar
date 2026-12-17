'use strict';
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {dist}=require('./Underworld');

// Approach Goblin Watch, sprint back through the hall and let the party regroup.
for(const hz of [30,60,120]){
  const g=fresh();
  g.s.ix=12;
  Object.assign(g.p,{x:34,y:16,yaw:Math.PI/2});
  for(const member of g.s.party)member.up=true;
  g.floor.looted.push(1,2,3,4);
  g.s.scout=1;
  g.reload();
  const last=new Map();
  let fought=false;
  for(let frame=0;frame<10*hz;frame++){
    if(frame===2*hz)g.p.yaw=-Math.PI/2;
    g.tick(1/hz,frame<6*hz?{forward:1,run:frame>=2*hz}:{});
    if(g.s.combat)fought=true;
    assert.equal(new Set(g.company.map(a=>a.art)).size,4);
    for(const a of g.company){
      const previous=last.get(a.art);
      if(previous)assert(dist(a,previous)<=8.2/hz+1e-6,
        `${a.art} jumped at ${hz} Hz on frame ${frame}`);
      assert(g.world.free(a.x,a.y,.28));
      last.set(a.art,{x:a.x,y:a.y});
    }
  }
  assert(fought&&!g.s.combat);
  for(const a of g.company)assert(dist(a,g.p)<4);
}
