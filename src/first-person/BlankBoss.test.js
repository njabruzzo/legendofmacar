'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);

for(const damaged of [false,true])for(let n=2;n<=10;n++)test('Restore one boss victory on floor '+n+', malformed='+damaged,()=>{
  const game=fresh();
  for(let i=2;i<=n;i++){game.floor.lever=true;game.travel(i);}
  const boss=game.mobs.find(m=>m.boss);
  const key=boss.key;
  boss.key=damaged?{toString:null}:(n%2?' ':'');
  if(damaged)boss.hp=0;
  game.floor.boss=true;
  const g=reload(game);
  assert.equal(g.stair,false);
  const restored=g.mobs.find(m=>m.key===key&&m.boss);
  assert.ok(restored);
  const before=g.s.xp;
  if(damaged)assert.equal(restored.hp,0);
  else restored.hp=0;
  g.cleanup();
  assert.equal(g.stair,true);
  assert.equal(g.s.xp,before+boss.xp);
  const again=reload(g);
  again.cleanup();
  assert.equal(again.stair,true);
  assert.equal(again.s.xp,g.s.xp);
  assert.equal(again.s.kills,g.s.kills);
});
