'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function reload(fields){
  const game=fresh();
  game.spawn(0,['orc'],false);
  Object.assign(game.floor.foes[0][0],{x:game.p.x,y:game.p.y-3,mode:'chase'},fields);
  const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
  g.world.clear=()=>false;
  return [g,g.floor.foes[0][0]];
}

for(const fields of [{lost:{toString:null}},{last:{x:{toString:null},y:0}},{runeGuard:{toString:null}},{lost:-300}]){
  test('Resume an obstructed chase with damaged '+JSON.stringify(fields),()=>{
    const [g,m]=reload(fields);
    g.enemyStep(m,.02);
    assert.equal(m.lost,.02);
    assert.ok(Number.isFinite(m.x)&&Number.isFinite(m.y));
    assert.equal(m.last,undefined);
    assert.equal(m.mode,'chase');
  });
}

test('A valid last sighting and remaining search time survive reload',()=>{
  const last={x:1,y:2};
  const [g,m]=reload({last,lost:4.99});
  assert.deepEqual(m.last,last);
  g.enemyStep(m,.02);
  assert.equal(m.mode,'return');
});
