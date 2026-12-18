'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const floor of [2,10])test('Only the restored boss can grant victory on floor '+floor,()=>{
  const g=new Expedition(book,null,()=>.5);
  for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
  const boss=g.mobs.find(m=>m.boss);
  const escort=g.mobs.find(m=>m.ix===boss.ix&&!m.boss);
  assert.ok(escort);
  for(const killBoss of [false,true]){
    const saved=JSON.parse(JSON.stringify(g.s));
    const group=saved.floors[floor].foes[boss.ix];
    for(const m of group){
      if(m.boss)delete m.boss;
      else m.boss='false';
    }
    const loaded=new Expedition(book,saved,()=>.5);
    const victim=loaded.floor.foes[boss.ix].find(m=>m.key===(killBoss?boss:escort).key);
    victim.hp=0;
    loaded.cleanup();
    assert.equal(loaded.floor.boss,killBoss);
    assert.equal(loaded.stair,killBoss);
  }
});