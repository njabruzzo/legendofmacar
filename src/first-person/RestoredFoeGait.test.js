'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
require('./Figures');
const {Expedition,locomotion}=require('./Underworld');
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
// A normalized diagonal can round past one. Dropping the sign turns a
// backstep into a forward stride on the first frame after reload.
const theta=Math.PI/900;
const back={x:49.65,y:16,yaw:theta+Math.PI};
locomotion(back,back.x-.05*Math.sin(theta),back.y+.05*Math.cos(theta),1/60,back.yaw);
assert(back.moveForward<-.99);
assert.equal(restore(back).moveForward,back.moveForward);
for(const field of ['moveForward','moveSide']){
  for(const sign of [-1,1]){
    const rounded=sign*(1+Number.EPSILON);
    assert.equal(restore({[field]:rounded})[field],rounded);
    assert.equal(restore({[field]:sign*1.001})[field],undefined);
  }
}
const {catalog,prototypeCatalog,draw}=globalThis.MacarFigures;
for(const art of [...Object.keys(catalog),...Object.keys(prototypeCatalog)]){
  for(const low of [false,true]){
    const actor={...damaged,art,x:1,y:2,size:1.8,walking:true};
    const parts=draw(actor,0,1,false,0,low);
    assert(parts.every(part=>part.data.every(Number.isFinite)),art+' restored pose must be finite');
  }
}
console.log('Restored foe locomotion bounds and finite near/far articulated poses passed');
