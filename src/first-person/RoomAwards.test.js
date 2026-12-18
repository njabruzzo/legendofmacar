'use strict';
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');global.Chambers=require('./Chambers');
const book=require('../campaign/maps/campaign-levels.json');
const {Expedition}=require('./Underworld');
const copy=state=>JSON.parse(JSON.stringify(state));

const game=new Expedition(book,null,()=>.5);
const groups=Object.values(game.floor.foes).filter(group=>group.length&&!group[0].guard);
const first=groups.find(group=>group.length>1);
const second=groups.find(group=>group!==first);
assert(first&&second);
const start=game.s.xp;
const awards=new Map();
for(const group of [first,second]){
  const ix=group[0].ix;
  awards.set(ix,group.reduce((total,m)=>total+m.xp,0));
  for(const m of group)m.hp=0;
}
game.cleanup();
assert.equal(game.s.xp,start+[...awards.values()].reduce((a,b)=>a+b,0));
for(const [ix,xp] of awards){
  const entry=game.rooms[ix].name+' cleared · +'+xp+' XP';
  assert.equal(game.s.log.filter(line=>line===entry).length,1,entry);
}
