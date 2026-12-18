'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const projectileStep=Expedition.prototype.projectiles;
function simulate({life=1,wall=Infinity,dt=.2,x=1,y=0}={}){
  const owner={},hits=[];
  const g={s:{},p:{x,y},eyeZ:1.46,shots:[{x:0,y:0,z:1,vx:5.5,vy:0,life,owner}],
    world:{free:x=>x<wall,clear:(a,b)=>Math.max(a.x,b.x)<wall},
    receive:(...args)=>hits.push(args)};
  projectileStep.call(g,dt);
  return {hits:hits.length,shots:g.shots.length,owner:!hits.length||hits[0][0]===owner};
}
assert.deepEqual(simulate({life:.1}),{hits:1,shots:0,owner:true},'impact precedes expiry');
assert.deepEqual(simulate({life:.08}),{hits:0,shots:0,owner:true},'expiry precedes impact');
assert.deepEqual(simulate({wall:.8}),{hits:1,shots:0,owner:true},'cover behind impact');
assert.deepEqual(simulate({wall:.3}),{hits:0,shots:0,owner:true},'cover before impact');
assert.deepEqual(simulate({y:.53}),{hits:0,shots:1,owner:true},'near miss continues');
assert.deepEqual(simulate({y:.53,wall:.3}),{hits:0,shots:0,owner:true},'blocked miss stops');
assert.deepEqual(simulate({x:.1,life:.01}),{hits:1,shots:0,owner:true},'overlap hits immediately');
console.log('Projectile contact, cover and expiry respect temporal order.');
