'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function skirmish(i){
  const g=new Expedition(book,null,()=>.79);
  g.s.party[i].up=true;g.s.scout=i;g.rally();
  g.mobs=[];g.spawn(0,['orc','goblin'],false);
  const [far,near]=g.mobs,{x,y}=g.p;
  Object.assign(far,{x,y:y-5,mode:'chase'});
  Object.assign(near,{x:x-2,y:y-2,mode:'chase'});
  g.toggleLock();
  assert.equal(g.locked,far);
  g.s.combat={kin:[0,0,0,0,0]};
  g.scoutStep(0);
  const a=g.company[0];
  Object.assign(a,{x:x-1,y:y-1});
  assert(g.world.free(a.x,a.y,.29)&&g.world.clear(a,near)&&g.world.clear(a,far));
  return {g,a,near,far};
}

for(const i of [1,3]){
  const {g,a,near,far}=skirmish(i);
  assert.equal(g.kinTarget(g.p),far,'Formation still follows Macar’s lock');
  g.kinStep(.02);
  assert.equal(a.enemy,near,'Melee ally must not idle while an adjacent foe is reachable');
  assert.equal(a.aim,bearing(a,near));
  const hp=near.hp;
  g.kinStep(a.duration);
  assert(near.hp<hp);
  assert.equal(g.locked,far);
}
for(const i of [2,4]){
  const {g,a,far}=skirmish(i);
  g.kinStep(.02);
  assert.equal(a.enemy,far,'Ranged allies still prioritize the visible lock');
  const covered=skirmish(i);
  // The entrance barrel screens the distant foe from the shooter alone.
  Object.assign(covered.a,{x:35.5,y:61.25});
  Object.assign(covered.far,{x:33,y:58});
  Object.assign(covered.near,{x:34.5,y:62.25});
  const {world,p}=covered.g;
  for(const point of [covered.a,covered.far,covered.near]){
    assert(world.free(point.x,point.y,.45)&&world.clear(p,point));
  }
  assert(!world.clear(covered.a,covered.far)&&world.clear(covered.a,covered.near));
  covered.g.kinStep(.02);
  assert.equal(covered.a.enemy,covered.near,'A blocked shot must not hide an open target');
}
console.log('Companions prefer reachable targets without changing Macar’s lock.');
