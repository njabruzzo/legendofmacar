'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {fresh}=require('./Underworld.test');
const {bearing,dist}=require('./Underworld');

for(const chase of [false,true])test('Chapel · only a visible crown can cover the distant barrel, chase='+chase,()=>{
  const g=fresh();
  const crown=g.items.find(o=>o.act==='crown');
  g.s.ix=crown.ix;
  g.alert(g.s.ix);
  for(const foe of g.mobs)foe.hp=0;
  g.cleanup();
  const barrel=g.area.props.find(o=>o.name==='Barrel');
  g.behindMacar=chase;
  g.tick(.05,{sneak:chase});
  function aim(x,y,pitch){
    Object.assign(g.p,{x,y,pitch});
    g.p.yaw=bearing(g.p,barrel);
    assert(g.world.free(x,y,.33));
    if(chase)assert(g.rearViewClear(g.behindCamera()));
    assert(g.farAltarCask());
    return Math.acos(Math.cos(bearing(g.p,crown)-g.p.yaw));
  }

  // Aim through the crown above the jaws, outside the direct aim cone.
  const diff=aim(32.38,-.05,-.07);
  const d=dist(g.p,crown),h=g.sightAt(d*Math.cos(diff)).height-crown.z;
  assert(diff>.15&&d*Math.sin(diff)<.415&&h>1.236&&h<1.70);
  assert.equal(g.nearby()?.act,'crown');

  // Step to one side so the same barrel is clear of the entire altar.
  const rear=aim(33.6,-.7,chase?-.07:-.21);
  assert(rear>Math.PI/2&&dist(g.p,crown)*Math.sin(rear)>.64);
  assert.equal(g.nearby(),null);
  assert.equal(g.distantSupply(),'supplies');
});
