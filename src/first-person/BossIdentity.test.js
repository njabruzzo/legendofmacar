'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);

for(let n=2;n<=10;n++)test('An omitted boss key cannot open a new exit on floor '+n,()=>{
  const game=fresh();
  for(let i=2;i<=n;i++){game.floor.lever=true;game.travel(i);}
  const boss=game.mobs.find(m=>m.boss);
  const key=boss.key;
  delete boss.key;
  game.floor.boss=true;
  const g=reload(game);
  assert(g.mobs.some(m=>m.key===key&&m.hp>0));
  assert.equal(g.floor.boss,false);
  assert.equal(g.stair,false);
  assert.equal(reload(g).floor.boss,false);
  if(n<10)game.s.floors[n+1]=structuredClone(game.floor);
  else game.s.flags.set=true;
  assert.equal(reload(game).floor.boss,true);
});

for(let n=2;n<=10;n++)test('A restored escort keeps a won exit without duplicating rewards on floor '+n,()=>{
  const game=fresh();
  for(let i=2;i<=n;i++){game.floor.lever=true;game.travel(i);}
  const boss=game.mobs.find(m=>m.boss);
  const before=game.s.xp;
  boss.hp=0;
  game.cleanup();
  assert.equal(game.s.xp,before+boss.xp);
  const escort=game.floor.foes[boss.ix][0];
  const key=escort.key;
  delete escort.key;
  delete game.floor.boss;
  const g=reload(game);
  assert.equal(g.floor.foes[boss.ix][0].key,key);
  assert.equal(g.stair,true);
  const again=reload(g);
  again.cleanup();
  assert.equal(again.stair,true);
  assert.equal(again.s.xp,game.s.xp);
  assert.equal(again.s.kills,game.s.kills);
});
