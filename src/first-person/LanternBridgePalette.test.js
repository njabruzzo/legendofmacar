'use strict';
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');
require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');
global.Chambers=require('./Chambers');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');

const game=new MacarWorld.Expedition(require('../campaign/maps/campaign-levels.json'),null,()=>.7);
const bridge=game.rooms.find(r=>r.id==='north-cut');
assert(bridge&&bridge.scene==='bridge');
const candidate=MacarStone.build(game);
// The room identity selects the finish but its already-authored geometry is
// unchanged. Remove that identity after world generation for the generic finish.
const id=bridge.id;
bridge.id='north-cut-neutral';
const reference=MacarStone.build(game);
bridge.id=id;
for(const k of ['lights','dressing','shadows','hourglasses'])
  assert.deepEqual(candidate[k],reference[k]);

const connections=bridge.exits.filter(i=>i>=0).map(i=>[i,bridge.ix].sort((a,b)=>a-b).join(':')).sort();
assert.deepEqual(connections,['1:4','2:4','3:4','4:12']);
const seen=new Map(),ratios={
  oak:[[.89/.83,.78/.83,.66/.83],[.91/.88,.83/.88,.71/.88],[.59/.58,.53/.58,.45/.58]],
  iron:[[1.10/1.16,1.19/1.16,1.28/1.16]]
};
assert.equal(candidate.batches.length,reference.batches.length);
let tinted=0;
for(let j=0;j<candidate.batches.length;j++){
  const {data:a,...loc}=candidate.batches[j],{data:b,...refLoc}=reference.batches[j];
  assert.deepEqual(loc,refLoc);assert.equal(a.length,b.length);
  for(let i=0;i<a.length;i+=8){
    if(a[i]===b[i]&&a[i+1]===b[i+1]&&a[i+2]===b[i+2]&&a[i+3]===b[i+3]&&a[i+4]===b[i+4]){
      if(a[i+5]===b[i+5]&&a[i+6]===b[i+6]&&a[i+7]===b[i+7])continue;
    }else assert.fail('Bridge finish altered positions or UVs');
    const link=[loc.ix,loc.other].sort((a,b)=>a-b).join(':');
    assert(connections.includes(link)&&ratios[loc.key],'Tint outside intended oak/iron corridors');
    const matches=ratios[loc.key].some(expected=>expected.every((v,k)=>
      Math.abs(a[i+5+k]-v*b[i+5+k])<1e-5));
    assert(matches,'Unexpected bridge finish');
    if(!seen.has(link))seen.set(link,new Set());
    seen.get(link).add(loc.key);
    tinted++;
  }
}
assert.deepEqual([...seen.keys()].sort(),connections);
for(const keys of seen.values())assert.deepEqual([...keys].sort(),['iron','oak']);
console.log('Lantern Bridge: '+tinted+' RGB-only vertices in '+connections.length+' corridors; positions, UVs, other materials and scene metadata unchanged.');
