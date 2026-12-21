'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);

for(let n=1;n<=10;n++){
  function enter(){
    const game=fresh();
    for(let i=2;i<=n;i++){game.floor.lever=true;game.travel(i);}
    return game;
  }
  test('Padded guardian keys release the ruby lever once on floor '+n,()=>{
    const game=enter();
    const door=game.rooms.find(r=>r.action==='door');
    game.s.ix=door.ix;
    game.s.look=null;
    game.use();
    for(const foe of game.floor.foes[door.ix])foe.key=' '+foe.key+'\t';
    const g=reload(game);
    assert.equal(g.active(door),'door');
    for(const foe of g.floor.foes[door.ix])foe.hp=0;
    g.cleanup();
    assert.equal(g.active(door),'lever');
    const again=reload(g);
    again.cleanup();
    assert.equal(again.active(door),'lever');
    assert.equal(again.s.xp,g.s.xp);
  });
  if(n>1)test('Padded boss key preserves the fight and rewards on floor '+n,()=>{
    const game=enter();
    const boss=game.mobs.find(m=>m.boss);
    boss.key=' '+boss.key+' ';
    game.floor.boss=true;
    const g=reload(game);
    assert.equal(g.stair,false);
    g.mobs.find(m=>m.boss).hp=0;
    g.cleanup();
    assert.equal(g.stair,true);
    assert.equal(g.s.xp,game.s.xp+boss.xp);
    assert.equal(reload(g).stair,true);
  });
}
