'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
let g=new Expedition(book,null,()=>.5);
function walk(goal,reach=.12){
  for(let steps=0;dist(g.p,goal)>reach;steps++){
    assert(steps<300,'Blocked near '+g.room.name);
    g.face(bearing(g.p,goal)-g.p.yaw);
    g.walk(.025,{forward:1});
  }
}
function follow(action){
  assert.equal(g.guide.goal.act,action);
  if(g.guide.ix!==g.s.ix){
    walk(g.area);
    for(let hops=0;g.guide.ix!==g.s.ix;hops++){
      assert(hops<g.rooms.length);
      walk(g.guide.towards);
    }
  }
  const item=g.guide.goal;
  walk(item,1.6);
  g.face(bearing(g.p,item)-g.p.yaw);
  assert.equal(g.nearby(),item);
  g.command('use');
}
function lift(n){
  follow('return');
  assert.equal(g.fx.panel,'travel');
  g.command('travel',n);
  assert.equal(g.s.n,n);
}

// Skip both relics on the ruby route. Isolate traversal from combat by
// clearing encounters, then walk to the lift, both relics and the altar.
for(let n=2;n<=10;n++){
  g.floor.guard=g.floor.lever=true;
  g.command('travel',n);
  if(n>=8){
    for(const m of g.mobs)m.hp=0;
    g.cleanup();
  }
}
assert(g.floor.boss);
for(const [held,missing] of [['holy_hammer',/floor 9.*Holy Anvil/],['holy_anvil',/floor 8.*Holy Hammer/]]){
  const saved=JSON.parse(JSON.stringify(g.s));
  saved.found.push(held);
  const restored=new Expedition(book,saved,()=>.5);
  assert.match(restored.objective()[1],missing);
  assert.equal(restored.guide.goal.act,'return');
}
lift(9);
follow('anvil');
g=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
assert.match(g.objective()[1],/floor 8.*Holy Hammer/);
lift(8);
follow('hammer');
assert.match(g.objective()[1],/floor 10/);
lift(10);
follow('ritual');
for(let i=0;i<7;i++)follow('smash');
assert(g.s.won);
console.log('After the King, recover the Anvil first and return directly from the Hammer to the rite.');
