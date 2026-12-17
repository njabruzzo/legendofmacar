'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

// The old nine-step ray straddled the corner of the entrance pier.
for(const shift of [0,.06]){
  const g=new Expedition(book,null,()=>.73);
  g.mobs=[];
  g.spawn(0,['goblin'],false);
  const p=g.p,m=g.mobs[0],hp=m.hp,visible=shift>0;
  Object.assign(p,{x:28.31-shift,y:58.76-shift,pitch:0});
  Object.assign(m,{x:26.76-shift,y:60.31-shift});
  p.yaw=bearing(p,m);
  for(const q of [p,m])assert.ok(g.world.free(q.x,q.y,.45));
  assert.equal(g.world.clear(p,m),visible);
  assert.equal(g.world.clear(m,p),visible);
  assert.equal(g.aim(2.78,.63)===m,visible);
  g.strike();
  g.meleeStep(.4);
  assert.equal(m.hp<hp,visible);
}

// A short ray across the same corner has no interior terrain samples.
const g=new Expedition(book,null,()=>.73);
assert.equal(g.world.clear({x:27.59,y:59.44},{x:27.44,y:59.59}),false);
