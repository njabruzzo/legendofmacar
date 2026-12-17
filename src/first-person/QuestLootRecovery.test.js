'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
let g=new Expedition(book,null,()=>.5);
const reload=()=>{g=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);};
const marker=()=>g.rooms.find(r=>['crown','tooth','hammer','anvil'].includes(r.action)).ix;
function claim(action){
  const item=g.items.find(o=>o.act===action);
  assert.ok(item,'Missing '+action+' on floor '+g.s.n);
  g.s.ix=item.ix;
  Object.assign(g.p,{x:item.x,y:item.y+1.2});
  g.p.yaw=bearing(g.p,item);
  if(g.hostile(g.room)){
    g.alert(item.ix);
    for(const foe of g.floor.foes[item.ix])foe.hp=0;
    g.cleanup();
  }
  assert.equal(g.nearby().act,action);
  g.command('use');
}

// A carried tooth or one returned to the altar must not reappear even if
// the corresponding room's loot marker was lost in a partial save.
for(let n=1;n<=7;n++){
  if(n%2===0)claim('tooth');
  g.floor.lever=true;
  g.command('travel',n+1);
}
assert.equal(g.teeth,3);
assert.equal(g.s.altar.length,4);
for(let n=1;n<=7;n++){
  g.command('travel',n);
  const ix=marker();
  g.floor.looted=g.floor.looted.filter(i=>i!==ix);
  reload();
  assert.equal(g.active(g.rooms[ix]),null,'Tooth already accounted for on floor '+n);
}
assert.equal(new Set([...g.s.altar,...g.s.found]).size,7);

// Bypass both relics. A stale looted room flag alone cannot represent the
// unclaimed Hammer or Anvil, since these never transfer to the altar.
for(const n of [8,9]){
  g.command('travel',n);
  g.floor.looted.push(marker());
  g.floor.lever=true;
}
g.command('travel',10);
claim('ritual');
assert(!g.s.flags.set);
for(const [n,action] of [[9,'anvil'],[8,'hammer']]){
  g.command('travel',n);
  reload();
  assert.equal(g.guide.goal.act,action);
  const ix=marker(),id=g.data.quest.id;
  claim(action);
  assert.equal(g.floor.looted.filter(i=>i===ix).length,1);
  assert.equal(g.s.found.filter(k=>k===id).length,1);
  g.floor.looted=g.floor.looted.filter(i=>i!==ix);
  reload();
  assert.equal(g.active(g.rooms[ix]),null);
}
g.command('travel',10);
claim('ritual');
assert(g.s.flags.set);
for(let i=1;i<=7;i++){
  reload();
  claim('smash');
  assert.equal(g.s.smashes,i);
}
assert(g.s.won);
console.log('Carried and returned teeth stay claimed, missing relics recover and the final rite completes.');
