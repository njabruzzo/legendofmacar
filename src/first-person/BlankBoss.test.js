'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);

for(const padded of [false,true])for(const damaged of [false,true])for(let n=2;n<=10;n++)test('Restore one boss victory on floor '+n+', malformed='+damaged+', padded='+padded,()=>{
  const game=fresh();
  for(let i=2;i<=n;i++){game.floor.lever=true;game.travel(i);}
  const boss=game.mobs.find(m=>m.boss);
  const key=boss.key;
  if(padded)boss.name=' '+boss.name+'\t';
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

for(let n=2;n<=10;n++)test('Ambiguous records keep a won exit on floor '+n,()=>{
  const game=fresh();
  for(let i=2;i<=n;i++){game.floor.lever=true;game.travel(i);}
  const boss=game.mobs.find(m=>m.boss);
  const saved={...boss,boss:false,key:'',name:' '+boss.name+' '};
  game.floor.boss=true;
  for(const patch of [{key:null},{key:'unknown'},{art:'unknown'},{name:'Other'},{name:{toString:null}}]){
    Object.assign(boss,saved,patch);
    const g=reload(game);
    assert.equal(g.stair,true);
    assert(!g.mobs.some(m=>m.boss));
    assert.equal(g.s.xp,game.s.xp);
  }
});

for(const inHall of [true,false])for(let n=2;n<=10;n++)test('An unidentified foe cannot open the exit on floor '+n+', in hall='+inHall,()=>{
  const game=fresh();
  for(let i=2;i<=n;i++){game.floor.lever=true;game.travel(i);}
  const boss=game.mobs.find(m=>m.boss);
  const escort=game.mobs.find(m=>(m.ix===boss.ix)===inHall&&!m.boss);
  Object.assign(escort,{key:null,boss:true});
  const g=reload(game);
  const group=g.floor.foes[escort.ix];
  const guard=group.find(m=>m.key===null);
  assert.equal(guard.boss,false);
  guard.hp=0;
  g.cleanup();
  assert.equal(g.stair,false);
  g.mobs.find(m=>m.key===boss.key).hp=0;
  g.cleanup();
  assert.equal(g.stair,true);
  assert.equal(reload(g).stair,true);
});

for(let n=2;n<=10;n++)test('A patrol cannot copy the boss key on floor '+n,()=>{
  const game=fresh();
  for(let i=2;i<=n;i++){game.floor.lever=true;game.travel(i);}
  const boss=game.mobs.find(m=>m.boss);
  const patrol=game.mobs.find(m=>m.ix!==boss.ix);
  const index=game.floor.foes[patrol.ix].indexOf(patrol);
  const original=patrol.key;
  patrol.key=boss.key;
  const g=reload(game);
  const other=g.floor.foes[patrol.ix][index];
  assert.equal(other.key,original);
  assert(!other.boss);
  other.hp=0;
  g.cleanup();
  assert.equal(g.stair,false);
  assert.equal(g.mobs.find(m=>m.key===boss.key).ix,boss.ix);
});
