'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition,angle}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const flag of [undefined,"true",1,{}])for(const hz of [30,60,144])test('A saved rear pivot without its chase flag finishes before forward motion at '+hz+' Hz, flag='+JSON.stringify(flag),()=>{
  const game=fresh();
  game.spawn(0,['orc'],false);
  const orc=game.floor.foes[0][0];
  game.mobs=[orc];
  const {x,y}=game.area.posts[1];
  Object.assign(orc,{x:x+1.4,y,mode:'chase',last:{x:x+1.4,y},travelled:0,yaw:-Math.PI/2,cd:5,lost:1});
  Object.assign(game.p,{x:orc.x+4,y});
  game.enemyStep(orc,1/hz);
  assert.equal(orc.pivoting,true);
  orc.turnToChase=flag;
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
