'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

const g=new Expedition(book,null,()=>.5);
for(const brother of g.s.party)brother.up=true;
g.s.scout=1;
g.refresh();
g.rally();
const ids=g.company.map(a=>a.ally);
assert.equal(ids.length,4);
const station=g.station;
g.station=()=>undefined;
g.sneak=true; // All four follow, without an independent guide.
function step(){
  g.time+=1/60;
  g.scoutStep(1/60);
}
for(let i=0;i<20;i++)step();
assert(g.company.every(a=>dist(a,g.p)>2),'Keep useful positions while slots are blocked');

// Simulate entering the next hall before a full rank can fit. Old slots
// must not pull actors back into the previous room on each retry.
const next=g.world.areas[1];
for(let i=0;i<240;i++){
  g.p.y=Math.max(next.y,g.p.y-.08);
  step();
  assert.deepEqual(g.company.map(a=>a.ally),ids);
  assert(g.company.every(a=>dist(a,g.p)<=6.8),'Never restore a distant cached rank');
}
const waiting=g.company.slice();
g.station=station;
for(let i=0;i<100;i++)step();
assert.deepEqual(g.company.map(a=>a.ally),ids);
assert(waiting.every((a,i)=>a===g.company[i]),'Rejoin without remaking the waiting actors');
assert.equal(new Set(g.company.map(a=>a.slot.x+','+a.slot.y)).size,4);
assert(g.company.every(a=>dist(a,a.slot)<.12),'Move back to each distinct station');

// A wall between party and player also makes a nearby waiting spot invalid.
g.station=()=>undefined;
g.world.clear=(a,b)=>dist(a,b)<.1;
for(let i=0;i<20;i++)step();
assert(g.company.every(a=>dist(a,g.p)<.1),'Return through cover when the old room is cut off');

// Occlusion can change before the next scheduled slot refresh.
const h=new Expedition(book,null,()=>.5);
for(const brother of h.s.party)brother.up=true;
h.s.scout=1;
h.refresh();
h.rally();
h.sneak=true;
h.scoutStep(1/60);
h.station=()=>undefined;
h.world.clear=(a,b)=>dist(a,b)<.1;
h.time+=1/60;
h.scoutStep(1/60);
assert.equal(h.company.length,4);
assert(h.company.every(a=>h.world.clear(a,h.p)),'Never reset a blocked actor to a stale slot between updates');
