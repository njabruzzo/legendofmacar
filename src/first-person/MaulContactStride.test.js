'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');


function strike(contact,ticks,input={forward:-1},yaw=0){
  const g=new Expedition(book,null,()=>.99);
  g.mobs=[];
  g.spawn(0,['orc'],false);
  const m=g.mobs[0];
  Object.assign(m,{x:g.p.x,y:g.p.y-2.74,hp:1,cd:2});
  g.p.yaw=yaw;
  g.strike();
  assert.equal(g.pendingStrike.target,m);
  g.pendingStrike.remaining=contact;
  for(const dt of ticks)g.tick(dt,input);
  return {kills:g.s.kills,position:g.p.y,yaw:g.p.yaw};
}

for(const hz of [30,60,120]){
  test('Backing out after maul contact preserves the hit at '+hz+' Hz',()=>{
    const contact=.005;
    const exact=strike(contact,[contact,1/hz-contact]);
    assert.equal(exact.kills,1);
    const frame=strike(contact,[1/hz]);
    assert.equal(frame.kills,exact.kills);
    assert(Math.abs(frame.position-exact.position)<1e-8);
  });
}
test('Backing out before contact still misses',()=>{
  assert.equal(strike(.018,[.02]).kills,0);
});
test('Turning after contact preserves the hit without skipping the rest of the turn',()=>{
  const input={turn:1};
  const hit=strike(.005,[.03],input,.74);
  assert.equal(hit.kills,1);
  assert(Math.abs(hit.yaw-(.74+.03*2.14))<1e-8);
  assert.equal(strike(.02,[.03],input,.74).kills,0);
});
