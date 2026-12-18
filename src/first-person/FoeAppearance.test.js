'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
for(const key of ['orc','spiderHuge','rat','firegiant']){
  const game=new Expedition(book,null,()=>.5);
  game.spawn(0,[key],false);
  const [original]=game.floor.foes[0];
  const state=JSON.parse(JSON.stringify(game.s));
  const [saved]=state.floors[1].foes[0];
  saved.hp=2;
  delete saved.art;
  saved.size=null;
  const restored=new Expedition(book,state,()=>.5);
  const [foe]=restored.floor.foes[0];
  assert.equal(foe.art,original.art);
  assert.equal(foe.size,original.size);
  assert.equal(foe.hp,2);
  assert(Number.isFinite(restored.bodyRadius(foe)));
  foe.art='custom';foe.size=1.23;
  const [variant]=new Expedition(book,restored.s,()=>.5).floor.foes[0];
  assert.equal(variant.art,'custom');
  assert.equal(variant.size,1.23);
}
