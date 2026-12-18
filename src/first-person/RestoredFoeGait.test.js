'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
require('./Figures');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

const game=new Expedition(book);
const foe=game.mobs.find(m=>m.hp>0);
assert(foe,'campaign has a living foe');
const ix=foe.ix,index=game.floor.foes[ix].indexOf(foe);
assert(index>=0,'foe belongs to the saved floor');
const restore=fields=>{
  const saved=JSON.parse(JSON.stringify(game.s));
  Object.assign(saved.floors[saved.n].foes[ix][index],fields);
  const restored=new Expedition(book,saved);
  return restored.floor.foes[ix][index];
};
const damaged=restore({moveForward:1e300,moveSide:-3,hitSide:2,travelled:Number.MAX_VALUE});
assert.equal(damaged.moveForward,undefined);
assert.equal(damaged.moveSide,undefined);
assert.equal(damaged.hitSide,undefined);
assert.equal(damaged.travelled,0);
assert.equal(restore({travelled:-1}).travelled,0);
const valid={moveForward:.6,moveSide:-.8,hitSide:.4,travelled:123.45};
const healthy=restore(valid);
for(const [key,value] of Object.entries(valid))assert.equal(healthy[key],value);
const {catalog,prototypeCatalog,draw}=globalThis.MacarFigures;
for(const art of [...Object.keys(catalog),...Object.keys(prototypeCatalog)]){
  for(const low of [false,true]){
    const actor={...damaged,art,x:1,y:2,size:1.8,walking:true};
    const parts=draw(actor,0,1,false,0,low);
    assert(parts.every(part=>part.data.every(Number.isFinite)),art+' restored pose must be finite');
  }
}
console.log('Restored foe locomotion bounds and finite near/far articulated poses passed');
