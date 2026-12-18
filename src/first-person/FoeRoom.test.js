'use strict';
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);

for(const broken of [999,undefined,null,0,'7']){
  const original=fresh(),first=original.mobs[0],home=first.ix;
  first.ix=broken;
  const g=reload(original),m=g.mobs[0];
  Object.assign(g.p,{x:m.x,y:m.y+2,yaw:0});
  g.tick(.02,{});
  assert.equal(m.ix,home);
  assert.equal(m.mode,'chase');
  assert.ok(g.floor.awake[home]);
  assert.equal(reload(g).mobs[0].ix,home);
}

// A pursuer crossing rooms still belongs to the original encounter.
const game=fresh(),foe=game.mobs[0],home=foe.ix;
Object.assign(foe,{ix:0,x:game.p.x,y:game.p.y-1.5,mode:'chase'});
const resumed=reload(game),actor=resumed.mobs[0];
assert.equal(actor.ix,home);
assert.deepEqual([actor.x,actor.y],[foe.x,foe.y]);
actor.hp=0;
resumed.cleanup();
assert.ok(!resumed.floor.foes[home].includes(actor));
assert.equal(resumed.floor.foes[home].length,1);
