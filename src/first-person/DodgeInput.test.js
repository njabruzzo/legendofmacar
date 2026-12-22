'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const book=require('../campaign/maps/campaign-levels.json');
const {Expedition,dodgeCost}=require('./Underworld');

for(const arg of [{side:NaN,forward:1},{side:Infinity,forward:0},
  {side:1,forward:NaN},{side:1,forward:-Infinity},{side:'1',forward:1}]){
  const g=new Expedition(book);
  const p=JSON.stringify(g.p);
  g.command('dodge',arg);
  assert.equal(JSON.stringify(g.p),p,'Invalid input must not spend stamina or set a dodge');
  assert.equal(g.timers.evade,0);
  assert(!g.fx.dodge);
  g.tick(1/60);
  assert(Number.isFinite(g.p.x)&&Number.isFinite(g.p.y));
}

for(const [arg,side,forward] of [[undefined,0,0],[null,0,0],[{},0,0],
  [{side:1,forward:0},1,0],[{side:-1,forward:1},-1,1]]){
  const g=new Expedition(book);
  g.p.yaw=.42;
  const stamina=g.p.stamina;
  g.command('dodge',arg);
  const yaw=.42+(side||forward?Math.atan2(side,forward):Math.PI);
  assert.equal(g.p.stamina,stamina-dodgeCost);
  assert(g.timers.evade>0);
  assert(Math.abs(g.dash.x-Math.sin(yaw))<1e-10);
  assert(Math.abs(g.dash.y+Math.cos(yaw))<1e-10);
}
console.log('Dodge commands: invalid axes ignored, neutral and directional dodges preserved');
