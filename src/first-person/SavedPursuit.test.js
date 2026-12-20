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

for(const hz of [30,60,144,240])test('Pursuer plants at the last sighting until Macar reappears, '+hz+' Hz',()=>{
  const [g,m]=reload({yaw:0,travelled:0,cd:3});
  g.mobs=[m];
  m.last={x:m.x,y:m.y-.37};
  for(let i=0;i<hz;i++)g.enemyStep(m,1/hz);
  assert.equal(m.mode,'chase');
  assert(Math.abs(m.y-m.last.y)<1e-8);
  assert(Math.abs(m.travelled-.37)<1e-8);
  assert(!m.walking);
  assert.equal(m.moveForward,0);
  assert.equal(m.moveSide,0);
  assert(Math.abs(m.yaw)<1e-8);
  g.world.clear=()=>true;
  g.enemyStep(m,1/hz);
  assert(m.walking);
  assert.equal(m.lost,0);
});
