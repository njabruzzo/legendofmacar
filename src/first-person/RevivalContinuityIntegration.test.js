'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const book=require('../campaign/maps/campaign-levels.json');
const {Expedition}=require('./Underworld');

// Every real body-to-party handoff, with continuous simulation rather than
// immediately reloading the newly recruited companion as in kinCrossings.
const origins=[1,2,3,4];
function* permutations(order=[],remaining=origins){
  if(!remaining.length){yield order;return;}
  for(const n of remaining)yield* permutations([...order,n],remaining.filter(i=>i!==n));
}
for(const order of permutations()){
  let seed=219;
  const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  let g=new Expedition(book,null,rng);
  const recruited=[];
  for(const origin of order){
    const item=g.items.find(o=>o.spirit&&o.origin===origin);
    assert(item,'Missing unrecruited body');
    Object.assign(g.p,{x:item.x,y:item.y+1.3,yaw:0,pitch:-.38});
    assert.equal(g.nearby()?.act,item.act);
    g.command('use');
    const rise=g.revivals.find(a=>a.art===item.art);
    assert(rise,'Expected visible rise');
    for(let t=0;t<100&&g.revivals.includes(rise);t++)g.tick(1/60);
    assert(!g.revivals.includes(rise),'Rise never completed');
    const actor=g.company.find(a=>a.art===item.art);
    assert(actor,'Missing active companion');
    assert.ok(Math.hypot(actor.x-rise.x,actor.y-rise.y)<1e-8,'Handoff jumps from the body');
    assert.equal(actor.yaw,rise.yaw,'Handoff changes heading');
    recruited.push(item.art);
    assert.equal(g.allies,recruited.length);
    assert.deepEqual(g.company.map(a=>a.art).sort(),[...recruited].sort());
    assert(!g.items.some(o=>o.spirit&&o.origin===origin));
    g=new Expedition(book,JSON.parse(JSON.stringify(g.s)),rng);
    assert.equal(g.allies,recruited.length);
    assert.deepEqual(g.company.map(a=>a.art).sort(),[...recruited].sort());
    assert(!g.items.some(o=>o.spirit&&o.origin===origin));
  }
}
console.log('24 orders, 96 visible revival handoffs and reloads');
