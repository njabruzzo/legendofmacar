'use strict';
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');global.Chambers=require('./Chambers');
const book=require('../campaign/maps/campaign-levels.json');
const {Expedition}=require('./Underworld');
const copy=state=>JSON.parse(JSON.stringify(state));

const game=new Expedition(book,null,()=>.5);
const n=game.maps.findIndex(rooms=>rooms?.some(r=>r.action==='noz'));
for(let level=2;level<=n;level++){game.floor.lever=true;game.travel(level);}
for(const [encoded,owned] of [['false',false],['0',false],['true',true],['1',true],[{},false],[[],false],[2,false],['unknown',false]]){
  const saved=copy(game.s);
  saved.ix=game.rooms.find(r=>r.action==='noz').ix;
  delete saved.eye;
  Object.assign(saved.flags,{bronze:encoded,dust:encoded,toy:encoded});
  const g=new Expedition(book,saved,()=>.5);
  assert.equal(g.active(),'noz');
  const before=g.s.bag.gp;
  g.command('trade','bronze');
  g.command('trade','bronze');
  assert.equal(g.s.bag.gp,before+(owned?50:0));
  assert.equal(g.s.flags.bronze,false);
  assert.equal(g.s.flags.dust,owned);
  assert.equal(g.s.flags.toy,owned);
}
