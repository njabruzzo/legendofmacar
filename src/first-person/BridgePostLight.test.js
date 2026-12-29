'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');

test('Lantern Bridge posts clear the rear camera without losing their light',()=>{
  const game=fresh();
  const bridge=game.world.areas.find(a=>game.rooms[a.ix].id==='north-cut');
  assert.equal(bridge.scene,'bridge');
  const posts=defer=>MacarStone.build(game,defer).lights.filter(a=>a.h===.77);
  const near=a=>Math.hypot(a.x-bridge.x,a.y-bridge.y)<10;
  const lamps=posts(true);
  assert.deepEqual(lamps,posts(false),'Lazy and eager builds agree');
  // Use the same corridors with ordinary walls as a reference for lamp
  // positions, intensity, colour and ordering. Only the camera marker varies.
  bridge.scene='hall';
  const ordinary=posts(true);
  const crossing=ordinary.filter(near);
  assert.equal(crossing.length,8);
  assert(crossing.some(a=>a.ice)&&crossing.some(a=>!a.ice));
  assert(crossing.every(a=>!a.wallTorch),'Ordinary corridor posts stay unchanged');
  assert(lamps.some(a=>near(a)&&a.wallTorch&&Math.abs(a.x-23.51)<1e-6&&Math.abs(a.y-30.47)<1e-6),
    'The West Cut approach uses the same rear clearance as wall torches');
  assert.deepEqual(lamps,ordinary.map(a=>near(a)?{...a,wallTorch:true}:a));
});
