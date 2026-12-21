'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const key of [{toString:null},[{toString:null}],42])for(const known of [true,false]){
  test('Resume combat with damaged enemy key '+JSON.stringify(key)+', known='+known,()=>{
    const game=fresh();
    game.spawn(0,['orc'],false);
    const m=game.floor.foes[0][0];
    Object.assign(m,{x:game.p.x,y:game.p.y-2,key,mode:'chase',hp:3});
    if(!known)m.name='Unidentified';
    const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
    g.tick(.02,{});
    const foe=g.floor.foes[0][0];
    assert.equal(foe.key,known?'orc':'foe');
    assert.equal(foe.hp,3);
    assert.equal(foe.guard,false);
    assert.equal(foe.boss,false);
    const again=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
    again.tick(.02,{});
    assert.equal(again.floor.foes[0][0].key,foe.key);
  });
}

test('Room roster distinguishes elemental variants sharing a name and model',()=>{
  const game=fresh();
  for(let n=1;n<=10;n++){
    if(n>1){game.floor.lever=true;game.travel(n);}
    const expected=game.mobs.map(m=>m.key);
    for(const m of game.mobs)m.key={toString:null};
    const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
    g.tick(.01,{});
    assert.deepEqual(g.mobs.map(m=>m.key),expected);
  }
});
