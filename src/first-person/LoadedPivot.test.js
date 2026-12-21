'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);

for(const hz of [30,60,144])for(const flag of [false,undefined]){
  test('Loaded Slam leaves a completed pivot behind at '+hz+' Hz, flag='+flag,()=>{
    const game=fresh();
    game.spawn(0,['orc'],false);
    const orc=game.floor.foes[0][0];
    const {x,y}=game.area.posts[1];
    Object.assign(orc,{x:x+1.4,y,sx:x+1.9,sy:y-Math.sqrt(.75),mode:'chase',
      wind:.25,attack:'Slam',aim:Math.PI/2,duration:.91,turnToChase:flag,pivoting:true});
    const g=reload(game);
    const m=g.floor.foes[0][0];
    g.mobs=[m];
    assert.equal(m.wind,.25);
    assert.equal(m.yaw,Math.PI/2);
    g.p.x=m.x+20;
    g.p.y=m.y;
    g.enemyStep(m,1/hz);
    assert.equal(m.mode,'return');
    const start=m.x;
    g.enemyStep(m,1/hz);
    assert.ok(m.x>start);
    assert.ok(m.moveForward>0);
    assert.equal(m.pivoting,false);
    assert.equal(m.turnToChase,false);
    assert.equal(m.hits,0);
  });
}
