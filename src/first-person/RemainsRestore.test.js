'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const book=require('../campaign/maps/campaign-levels.json');
const {Expedition}=require('./Underworld');

// Old or damaged saves may contain a non-array remains collection.
// The campaign must load, and existing cleared encounters must stay cleared.
for(const malformed of [undefined,null,false,0,42,'bones',{}, {length:2}, {0:{art:'skeleton'}}]){
  const g=new Expedition(book);
  g.floor.remains=malformed;
  const cleared=g.floor.cleared.slice();
  const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)));
  assert.deepEqual(restored.floor.remains,[]);
  assert.deepEqual(restored.corpses,[]);
  assert.deepEqual(restored.floor.cleared,cleared);
  restored.tick(1/60);
}
// Do not compact valid arrays: in-flight projectiles refer to corpse slots.
const g=new Expedition(book);
const body={key:'skeleton',art:'skeleton',x:g.p.x,y:g.p.y,size:1.9,yaw:0};
g.floor.remains=[null,body];
const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)));
assert.deepEqual(restored.floor.remains,[null,body]);
assert.equal(restored.corpses.length,1);
assert.equal(restored.corpses[0].key,'skeleton');
