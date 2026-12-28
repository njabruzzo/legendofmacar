'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {fresh}=require('./Underworld.test');
const {bearing,dist}=require('./Underworld');

test('Chapel · chase aim must hit the distant stand to leave the rear crown alone',()=>{
  const g=fresh();
  const crown=g.items.find(o=>o.act==='crown');
  g.s.ix=crown.ix;
  g.alert(crown.ix);
  const stand=g.area.props.find(o=>o.name==='Candelabrum_tall');
  g.behindMacar=true;
  g.tick(.05,{sneak:true});
  Object.assign(g.p,{x:31.98,y:-.65,pitch:-.07});
  g.p.yaw=bearing(g.p,stand);
  assert(g.world.free(g.p.x,g.p.y,.33));
  g.command('use');
  assert.match(g.message,/guarded/);
  for(const foe of g.mobs)foe.hp=0;
  g.cleanup();
  assert(g.rearViewClear(g.behindCamera()));
  assert(g.aimedDistantProp(stand,6)&&g.sightsStone(stand,0,0,stand.h));
  assert.equal(g.nearby(),null);

  // Still in the angular cone, but beyond even the widest branches.
  g.p.yaw+=.14;
  assert(g.rearViewClear(g.behindCamera()));
  assert(g.aimedDistantProp(stand,6)&&dist(g.p,stand)*Math.sin(.14)>.49);
  assert.equal(g.nearby()?.act,'crown');
});
