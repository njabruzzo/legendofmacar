'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {angle}=require('./Underworld');

for(const hz of [30,60,144])for(const side of [-1,1]){
  test('An interrupted Slam releases the completed rear pivot at '+hz+' Hz, side '+side,()=>{
    const g=fresh();
    g.spawn(0,['orc'],false);
    const m=g.floor.foes[0][0];
    g.mobs=[m];
    const {x,y}=g.area.posts[1];
    Object.assign(m,{x:x+1.4,y,mode:'chase',turnToChase:true,travelled:0,yaw:-Math.PI/2,cd:0});
    m.sx=m.x+.5;
    m.sy=m.y+side*Math.sqrt(.75);
    Object.assign(g.p,{x:m.x+4,y});
    g.enemyStep(m,1/hz);
    assert.equal(m.pivoting,true);
    g.p.x=m.x+1.5;
    for(let i=0;i<hz&&!m.wind;i++)g.enemyStep(m,1/hz);
    assert.equal(m.attack,'Slam');
    assert.equal(m.travelled,0);
    const yaw=m.yaw;
    g.p.x=m.x+20;
    g.enemyStep(m,1/hz);
    assert.equal(m.mode,'return');
    assert.equal(m.wind,0);
    // Home is 60 degrees away, inside a normal forward stride.
    g.enemyStep(m,1/hz);
    assert.ok(m.travelled>0);
    assert.ok(m.moveForward>0);
    assert.equal(m.pivoting,false);
    assert.ok(Math.abs(angle(m.yaw-yaw))<=4/hz+1e-8);
  });
}
