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

for(const encoded of [{},[],2,'unknown']){
  const game=new Expedition(book,null,()=>.5);
  const saved=copy(game.s);
  Object.assign(saved.floors[1],{guard:encoded,lever:encoded});
  saved.floors[2]={...copy(saved.floors[1]),boss:encoded};
  const restored=new Expedition(book,saved,()=>.5);
  assert.equal(restored.stair,false);
  assert.equal(restored.floor.guard,false);
  restored.travel(2);
  assert.equal(restored.stair,false);
  restored.travel(3);
  assert.equal(restored.s.n,2,'Neither exit should bypass the guardian or boss');
}

// A corrupted marker must not strand a party after the boss died.
for(const escort of [false,true]){
  const game=new Expedition(book,null,()=>.5);
  game.floor.lever=true;
  game.travel(2);
  const saved=copy(game.s),f=saved.floors[2];
  const room=game.rooms.find(r=>r.foes.includes(game.data.boss.key));
  f.boss='unknown';
  f.foes[room.ix]=escort?f.foes[room.ix].filter(m=>!m.boss):[];
  if(escort)assert.ok(f.foes[room.ix].length);
  else f.cleared.push(room.ix);
  const restored=new Expedition(book,saved,()=>.5);
  assert.equal(restored.stair,true);
}

// A missing victory marker cannot strand a cleared encounter or respawn its boss.
for(let n=2;n<=10;n++)for(const stage of ['alive','escort','cleared'])for(const absent of [null,undefined]){
  const game=new Expedition(book,null,()=>.5);
  for(let floor=2;floor<=n;floor++){
    game.floor.lever=true;
    game.travel(floor);
  }
  game.floor.lever=false;
  const boss=game.mobs.find(m=>m.boss);
  if(stage!=='alive'){
    for(const m of game.floor.foes[boss.ix])if(m.boss||stage==='cleared')m.hp=0;
    game.cleanup();
  }
  game.floor.boss=absent;
  const restored=new Expedition(book,copy(game.s),()=>.5);
  assert.equal(!!restored.stair,stage!=='alive',stage+' stair after loss of boss flag');
  assert.equal(restored.mobs.some(m=>m.boss),stage==='alive');
  assert.equal(restored.floor.boss,stage!=='alive');
  if(stage!=='alive'&&n<10){
    restored.travel(n+1);
    assert.equal(restored.s.n,n+1);
  }
}

// A lost encounter record by itself is not evidence of a kill.
{
  const game=new Expedition(book,null,()=>.5);
  game.floor.lever=true;
  game.travel(2);
  const boss=game.mobs.find(m=>m.boss);
  delete game.floor.boss;
  delete game.floor.foes[boss.ix];
  const restored=new Expedition(book,copy(game.s),()=>.5);
  assert.equal(restored.stair,false);
  assert(restored.mobs.some(m=>m.boss&&m.hp>0));
}

// A stale but well-formed King flag can either seal a defeated hall or
// let a first-time party skip a living King. No rewards replay on repair.
for(const stage of ['alive','escort','cleared']){
  const game=new Expedition(book,null,()=>.5);
  game.floor.lever=true;
  game.travel(2);
  const hall=game.goblinKing.ix;
  if(stage!=='alive'){
    for(const m of game.floor.foes[hall])if(m.boss||stage==='cleared')m.hp=0;
    game.cleanup();
  }
  const won=stage!=='alive';
  for(const flag of [!won,Number(!won),String(!won)]){
    const saved=copy(game.s),floor=saved.floors[2];
    floor.boss=flag;
    if(stage==='escort')Object.assign(floor.foes[hall][0],{boss:'false',hp:{toString:null}});
    const restored=new Expedition(book,saved,()=>.5);
    assert.equal(restored.stair,won);
    assert.equal(!!restored.goblinKing,!won);
    assert.equal(restored.s.xp,game.s.xp);
    assert.equal(restored.s.kills,game.s.kills);
    restored.travel(3);
    assert.equal(restored.s.n,won?3:2);
  }
}

// Health normalization runs later. Missing or malformed HP is not a kill.
for(const hp of [undefined,{toString:null}]){
  const game=new Expedition(book,null,()=>.5);
  game.floor.lever=true;
  game.travel(2);
  game.goblinKing.hp=hp;
  game.floor.boss=true;
  const restored=new Expedition(book,copy(game.s),()=>.5);
  assert(restored.goblinKing.hp>0);
  assert.equal(restored.stair,false);
}
