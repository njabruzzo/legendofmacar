'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const pin of [0,1]){
  const g=new Expedition(book,null,()=>.5);
  g.floor.lever=true;g.command('travel',2);
  const stair=g.items.find(o=>o.act==='stair');
  g.s.ix=stair.ix;
  Object.assign(g.p,{x:stair.x,y:stair.y+1.2});
  g.p.yaw=bearing(g.p,stair);
  g.floor.boss=true;
  g.command('pin',pin);
  assert.equal(g.guide.ix,pin);
  assert.equal(new Expedition(book,JSON.parse(JSON.stringify(g.s))).guide.ix,pin);
  g.command('use');
  assert.equal(g.fx.travel,3);
  g.command('travel',3);
  g.command('travel',2);
  for(const restored of [g,new Expedition(book,JSON.parse(JSON.stringify(g.s)))]){
    assert.equal(restored.s.ix,0);
    if(pin===0){
      assert.equal(restored.floor.pin,undefined,'Arrival fulfills a pin just as walking does');
      assert.equal(restored.guide.goal.act,'stair');
    }else{
      assert.equal(restored.floor.pin,pin);
      assert.equal(restored.guide.ix,pin);
    }
  }
}
console.log('Arriving by lift clears only the reached map pin.');
