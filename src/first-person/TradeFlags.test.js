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
// Test stock and flag recovery in a camp whose patrol has been defeated.
const camp=game.rooms.find(r=>r.action==="noz").ix;
game.floor.foes[camp]=[];
game.floor.cleared.push(camp);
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

// A carried bronze tooth establishes pickup even if the room history was lost.
// Selling it consumes the flag, so repair the room before the trade.
const bronze=game.rooms.find(r=>r.action==='bronze');
for(const marker of [true,'1',false,'false']){
  const saved=copy(game.s);
  saved.flags.bronze=marker;
  saved.ix=game.rooms.find(r=>r.action==='noz').ix;
  delete saved.eye;
  const g=new Expedition(book,saved,()=>.5);
  const owned=marker===true||marker==='1';
  assert.equal(g.active(bronze),owned?null:'bronze');
  g.command('trade','bronze');
  const restored=new Expedition(book,copy(g.s),()=>.5);
  assert.equal(restored.active(bronze),owned?null:'bronze');
  assert.equal(restored.floor.looted.filter(ix=>ix===bronze.ix).length,owned?1:0);
}

// Froren’s warning and its journal entry are one-time events. A missing
// room marker must not replay them when the saved story flag survived.
{
  const start=new Expedition(book,null,()=>.5);
  const toy=start.items.find(o=>o.act==='toy');
  start.s.ix=toy.ix;
  Object.assign(start.p,{x:toy.x,y:toy.y+1.2,yaw:0});
  const before=copy(start.s);
  start.command('use');
  assert.equal(start.fx.speech.art,'toy');
  for(const marker of [true,'1',false,'false']){
    const heard=marker===true||marker==='1';
    const saved=copy(heard?start.s:before);
    saved.flags.toy=marker;
    saved.floors[1].looted=[];
    const restored=new Expedition(book,saved,()=>.5);
    assert.equal(restored.active(),heard?null:'toy');
    assert.equal(restored.items.some(o=>o.act==='toy'),!heard);
    restored.command('use');
    assert.equal(!!restored.fx.speech,!heard);
    assert.deepEqual(restored.s.log,start.s.log);
  }
}
