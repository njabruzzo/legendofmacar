'use strict';
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');global.Chambers=require('./Chambers');
const book=require('../campaign/maps/campaign-levels.json');
const {Expedition}=require('./Underworld');
const copy=state=>JSON.parse(JSON.stringify(state));

for(const [encoded,expected] of [['false',false],['0',false],['true',true],['1',true],[' FALSE ',false],[' True ',true]]){
  const game=new Expedition(book,null,()=>.5);
  const saved=copy(game.s);
  const floor=saved.floors[1];
  Object.assign(floor,{guard:encoded,lever:encoded,open:{0:encoded,future:'unknown'}});
  for(const key of ['traps','awake','vaults'])floor[key]={0:encoded};
  saved.floors[10]={...copy(floor),boss:encoded};
  const restored=new Expedition(book,saved,()=>.5);
  assert.equal(restored.stair,expected);
  assert.equal(restored.floor.guard,expected);
  assert.equal(restored.floor.open[0],expected);
  for(const key of ['traps','awake','vaults'])assert.equal(restored.floor[key][0],expected);
  assert.equal(restored.floor.open.future,'unknown');
  assert.equal(restored.s.floors[10].boss,expected);
  restored.travel(2);
  assert.equal(restored.s.n,expected?2:1);
}
