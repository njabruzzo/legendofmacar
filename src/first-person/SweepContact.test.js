'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');


function incoming(ticks,input,yaw=0,range=2.68){
  const g=new Expedition(book,null,()=>.99);
  g.mobs=[];
  g.spawn(0,['orc'],false);
  g.alert(0);
  const [m]=g.mobs;
  Object.assign(m,{x:g.p.x,y:g.p.y-range,aim:Math.PI,attack:'Sweep',wind:.005,duration:.58});
  g.p.yaw=yaw;
  for(const dt of ticks)g.tick(dt,input);
  return m.outcome;
}

for(const hz of [30,60,120]){
  test('A late retreat cannot evade an earlier sweep at '+hz+' Hz',()=>{
    assert.equal(incoming([1/hz],{forward:-1}),'hit');
  });
  test('A late approach cannot walk into a completed sweep at '+hz+' Hz',()=>{
    assert.equal(incoming([1/hz],{forward:1},0,2.76),'miss');
  });
  test('A late turn cannot undo an earlier parry at '+hz+' Hz',()=>{
    assert.equal(incoming([1/hz],{block:true,turn:1},1.34,1.6),'parry');
  });
}