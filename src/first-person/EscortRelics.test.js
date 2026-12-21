'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);

for(const prepared of [false,true])test('Restored King escort and relics on first load, prepared='+prepared,()=>{
  const game=fresh();
  for(let i=2;i<=10;i++){game.floor.lever=true;game.travel(i);}
  const king=game.mobs.find(m=>m.boss);
  king.hp=0;
  game.cleanup();
  game.floor.foes[king.ix][0].key=' ';
  delete game.floor.boss;
  game.s.flags.set=prepared;
  game.s.smashes=prepared?3:0;
  for(const g of [reload(game),reload(reload(game))]){
    assert.equal(g.floor.boss,true);
    for(const id of ['holy_hammer','holy_anvil'])
      assert.equal(g.s.found.filter(x=>x===id).length,Number(prepared));
    assert.equal(g.s.gear.filter(x=>x==='holy_hammer').length,Number(prepared));
    assert.equal(g.s.smashes,game.s.smashes);
    assert.equal(g.s.xp,game.s.xp);
    assert.equal(g.s.weapon,game.s.weapon);
  }
});
