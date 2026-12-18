'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function step(flank,hz){
  const game=fresh();
  game.spawn(0,['orc','orc'],false);
  const [rear,front]=game.floor.foes[0];
  Object.assign(rear,{x:game.p.x,y:game.p.y-4,mode:'chase',flank});
  Object.assign(front,{x:game.p.x,y:game.p.y-3.1,mode:'chase'});
  const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
  const [m]=g.floor.foes[0],x=m.x;
  g.enemyStep(m,1/hz);
  return [m.flank,Math.sign(m.x-x),m.y];
}

for(const hz of [30,60,120]){
  test('A saved pursuer can pass a blocking ally at '+hz+' Hz',()=>{
    const normal=step(undefined,hz);
    assert.notEqual(normal[1],0);
    for(const bad of [{toString:null},'left',Number.MAX_VALUE,2]){
      assert.deepEqual(step(bad,hz),normal);
    }
    for(const side of [-1,1]){
      const [choice,direction]=step(side,hz);
      assert.equal(choice,side);
      assert.equal(direction,-side);
    }
  });
}
