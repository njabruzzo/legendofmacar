'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);

for(let n=2;n<=9;n++)for(const stairs of [false,true]){
  test('Damaged hall identity after returning to floor '+n+', stairs='+stairs,()=>{
    const game=fresh();
    for(let i=2;i<=n;i++){game.floor.lever=true;game.travel(i);}
    const boss=game.mobs.find(m=>m.boss);
    if(stairs){
      boss.hp=0;
      game.cleanup();
    }else game.floor.lever=true;
    const survivor=game.floor.foes[boss.ix][0];
    const key=survivor.key;
    game.travel(n+1);
    assert.equal(game.s.n,n+1);
    game.travel(n);
    assert.equal(game.s.n,n);
    assert.equal(game.floor.foes[boss.ix][0],survivor);
    survivor.key=n%2?'  ':{toString:null};
    if(stairs)delete game.floor.boss;
    const g=reload(game);
    assert.equal(g.floor.foes[boss.ix][0].key,key);
    assert.equal(g.stair,stairs);
    const again=reload(g);
    again.travel(n+1);
    assert.equal(again.s.n,n+1);
    assert.equal(again.s.xp,game.s.xp);
    assert.equal(again.s.kills,game.s.kills);
    assert.deepEqual(again.s.bag,game.s.bag);
  });
}
