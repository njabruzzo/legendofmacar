'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,angle}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');


function resume(mode){
  const game=new Expedition(book,null,()=>.5);
  const m=game.mobs.find(m=>m.key==='goblin');
  Object.assign(m,{mode,yaw:Math.PI,travelled:0,cd:2});
  const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
  const actor=g.mobs.find(m=>m.key==='goblin');
  g.mobs=[actor];
  Object.assign(g.p,{x:actor.x,y:actor.y-4});
  return {g,actor};
}

test('A patrol with a missing or invalid mode turns before taking its first step',()=>{
  for(const mode of [undefined,null,'unknown',{}]){
    const {g,actor}=resume(mode);
    assert(g.ambushable(actor));
    const {x,y,yaw}=actor;
    g.enemyStep(actor,1/60);
    assert.equal(actor.mode,'chase');
    assert.equal(actor.x,x);
    assert.equal(actor.y,y);
    assert(Math.abs(angle(actor.yaw-yaw))<=7/60+1e-8);
  }
});

test('Valid patrol modes survive a reload',()=>{
  for(const mode of ['idle','return','chase'])assert.equal(resume(mode).actor.mode,mode);
});

test('A valid warning still commits a foe with a missing mode to its attack',()=>{
  const game=new Expedition(book,null,()=>.5);
  game.spawn(0,['orc'],false);
  const m=game.floor.foes[0][0];
  Object.assign(m,{mode:undefined,x:game.p.x,y:game.p.y-1.5,wind:.25,duration:.91,attack:'Slam',aim:Math.PI});
  const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
  const [foe]=g.floor.foes[0];
  assert.equal(foe.mode,'chase');
  g.enemyStep(foe,.05);
  assert.equal(foe.wind,.2);
  assert.equal(foe.yaw,Math.PI);
});