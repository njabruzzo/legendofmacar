'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);

for(const hz of [30,60,120])test('Dodge survives a save during a committed slam at '+hz+' Hz',()=>{
  const g=fresh();
  g.spawn(0,['orc'],false);
  const mob=g.floor.foes[0][0];
  Object.assign(mob,{x:g.p.x,y:g.p.y-1.5,mode:'chase',cd:0,wind:.12,duration:.91,attack:'Slam',aim:Math.PI,yaw:Math.PI});
  g.mobs=[mob];
  g.dodge(1,0);
  g.tick(1/hz);
  const loaded=reload(g);
  loaded.mobs=loaded.floor.foes[0];
  assert.equal(loaded.canDodge,false);
  for(let i=1;i<hz*.32;i++){
    g.tick(1/hz);
    loaded.tick(1/hz);
    assert.equal(loaded.p.x,g.p.x);
    assert.equal(loaded.p.y,g.p.y);
    assert.equal(loaded.timers.evade,g.timers.evade);
  }
  assert.equal(loaded.mobs[0].outcome,'dodge');
  assert.equal(loaded.p.dodgeState,undefined);
});
test('Invalid dodge data cannot launch the player or prolong immunity',()=>{
  for(const [x,y,remaining] of [[100,0,.1],[0,1,9],[0,0,.1],['1',0,.1]]){
    const g=fresh();
    g.p.dodgeState={x,y,remaining};
    const loaded=reload(g);
    assert.equal(loaded.timers.evade,0);
    assert.equal(loaded.p.dodgeState,undefined);
  }
});
