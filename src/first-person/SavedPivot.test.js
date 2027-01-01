'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition,angle}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function startPivot(hz,offset=0){
  const game=fresh();
  game.spawn(0,['orc'],false);
  const orc=game.floor.foes[0][0];
  game.mobs=[orc];
  const {x,y}=game.area.posts[1];
  Object.assign(orc,{x:x+1.4,y,mode:'chase',last:{x:x+1.4,y},travelled:0,yaw:-Math.PI/2+offset,cd:5,lost:1});
  Object.assign(game.p,{x:orc.x+4,y});
  game.enemyStep(orc,1/hz);
  assert.equal(orc.pivoting,true);
  return {game,orc};
}

for(const flag of [undefined,"true",1,{},true])for(const hz of [30,60,144])test('A restored rear pivot finishes before forward motion at '+hz+' Hz, flag='+JSON.stringify(flag),()=>{
  const {game,orc}=startPivot(hz);
  orc.turnToChase=flag;
  // Only the Goblin King can resume a flight instead of turning.
  if(flag===true)orc.flee={delay:.4,remaining:2};
  const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
  const m=g.floor.foes[0][0];
  for(let i=0;i<hz;i++){
    const yaw=m.yaw;
    g.enemyStep(m,1/hz);
    assert(Math.abs(angle(m.yaw-yaw))<=7/hz+1e-8);
    if(m.walking)assert(m.moveForward>=-1e-8);
  }
  assert(m.x>orc.x+.5);
  assert.equal(m.pivoting,false);
});

for(const hz of [30,60,144])for(const side of [-1,1]){
  test('A text heading keeps the rear pivot planted, '+hz+' Hz, side='+side,()=>{
    const {game,orc}=startPivot(hz,side*.1);
    const pose=orc.yaw;
    orc.yaw=' '+pose+' ';
    const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
    const m=g.floor.foes[0][0];
    g.enemyStep(m,1/hz);
    assert(Math.abs(angle(m.yaw-pose))<=7/hz+1e-8);
    assert.equal(m.walking,false);
    assert.equal(m.x,orc.x);
    assert.equal(m.y,orc.y);
  });
}
