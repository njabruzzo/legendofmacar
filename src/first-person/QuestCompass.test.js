'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
let g;
const reload=()=>{g=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);};
function use(action){
  const goal=g.items.find(o=>o.act===action);
  g.s.ix=goal.ix;
  Object.assign(g.p,{x:goal.x,y:goal.y+1.2});
  g.p.yaw=bearing(g.p,goal);
  assert.equal(g.nearby(),goal);
  g.command('use');
}
function win(ix){
  g.alert(ix);
  for(const foe of g.floor.foes[ix])foe.hp=0;
  g.cleanup();
  assert.equal(g.s.combat,null);
}

// Take the ruby route with zero to four recruits. Once the guard
// falls the journal changes to the lever, not the remaining optional kin.
for(const count of [0,1,2,3,4]){
  g=new Expedition(book,null,()=>.5);
  assert.equal(g.guide.goal.act,'pordoom');
  for(const key of ['talpor','pordoom','orbo','fendur'].slice(0,count))use(key);
  assert.equal(g.allies,count);
  if(count<4)assert.ok(g.guide.goal.dormant);
  else assert.equal(g.guide.goal.act,'crown');
  use('door');
  win(g.s.ix);
  assert.equal(g.objective()[1],'Throw the lift lever');
  assert.equal(g.guide.goal.act,'lever');
  use('lever');
  reload();
  assert.equal(g.guide.goal.act,'lift');
  assert.equal(g.allies,count);
}

// A pulled lever and empty guard room survive a lost guardian marker.
const lostMarkers=[undefined,null,"broken",{},[]];
for(const marker of [...lostMarkers,0,false,'0','false']){
  g=new Expedition(book,null,()=>.5);
  use('door');
  const live=JSON.parse(JSON.stringify(g.s));
  live.floors[1].guard=marker;
  live.floors[1].lever=true;
  const damaged=JSON.parse(JSON.stringify(live));
  for(const foe of damaged.floors[1].foes[g.s.ix])delete foe.hp;
  const repaired=new Expedition(book,damaged,()=>.5);
  assert(repaired.floor.foes[g.s.ix].some(foe=>foe.hp>0));
  assert.equal(repaired.stair,false,'repairing guardian HP must keep the stair sealed');
  const contested=new Expedition(book,live,()=>.5);
  assert(!contested.floor.guard,'a live guardian prevents inferred completion');
  assert.equal(contested.stair,false,'the same guardian must keep the stair sealed');
  contested.s.combat=null;
  contested.travel(2);
  assert.equal(contested.s.n,1,'leaving combat does not bypass the ruby encounter');
  g=contested;
  win(g.s.ix);
  assert.equal(g.guide.goal.act,'lever');
  use('lever');
  // The cleared group and pulled lever survive even a stale false marker.
  g.floor.guard=marker;
  reload();
  assert.equal(g.guide.goal.act,'lift');
  assert.equal(g.nearby()?.act,'lift');
  assert.equal(g.objective()[0],'A way down');
  use('lift');
  assert.equal(g.fx.travel,2);
}

// Take all lifts to bypass both relics. The first objective is still the
// king. Only his defeat should redirect the compass to the arrival lift.
for(let n=2;n<=10;n++){
  g.floor.lever=true;
  g.command('travel',n);
  assert.equal(g.s.n,n);
}
const arrival=JSON.stringify(g.s);
for(const relics of [[],['holy_hammer'],['holy_anvil'],['holy_hammer','holy_anvil']]){
  const saved=JSON.parse(arrival);
  saved.found.push(...relics);
  g=new Expedition(book,saved,()=>.5);
  assert.equal(g.objective()[1],'Defeat the Undying King');
  assert.equal(g.guide.goal.act,'ritual');
  win(g.guide.ix);
  reload();
  assert.equal(g.guide.goal.act,relics.length===2?'ritual':'return');
}
g=new Expedition(book,JSON.parse(arrival),()=>.5);
assert.equal(g.guide.goal.act,'ritual');
const throne=g.guide.ix;
assert.equal(g.rooms[throne].id,'throne-room');
assert.notEqual(g.guide.towards.ix,g.s.ix);
g.command('pin',1);
assert.equal(g.guide.ix,1);
g.command('pin',g.s.ix);
assert.equal(g.guide.ix,throne);
win(throne);
reload();
assert.equal(g.guide.goal.act,'return');
assert.equal(g.guide.ix,0);

for(const [n,action] of [[8,'hammer'],[9,'anvil']]){
  g.command('travel',n);
  assert.equal(g.guide.goal.act,action);
  win(g.guide.ix);
  use(action);
  g.command('travel',10);
  reload();
  assert.equal(g.guide.goal.act,n===8?'return':'ritual');
}
use('ritual');
reload();
assert.equal(g.guide.goal.act,'smash');
console.log('Compass follows the lever, last king, missing relics and final rite through reloads.');
