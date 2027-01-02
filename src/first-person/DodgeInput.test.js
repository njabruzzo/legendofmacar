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


// The marked Chapel encounter uses a neutral right sidestep on either
// input device. No axis is inferred from the enemy's current attack.
for(const yaw of [0,.42,Math.PI,-1.2])for(const status of ['live','dead','otherRoom','ordinary']){
  for(const [side,forward] of [[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]]){
    const g=new Expedition(book,null,()=>.5);
    const foe=g.mobs.find(m=>m.key==='fangedSkeleton');
    g.s.ix=foe.ix;
    Object.assign(g.p,{x:foe.x,y:foe.y+1.8,yaw});
    g.mobs=[foe];
    if(status!=='ordinary')assert.equal(g.startChapelDuel(foe),true);
    if(status==='dead')foe.hp=0;
    if(status==='otherRoom')foe.ix++;
    const stamina=g.p.stamina;
    g.command('dodge',{side,forward});
    const direction=yaw+(side||forward?Math.atan2(side,forward):status==='live'?Math.PI/2:Math.PI);
    assert.equal(g.p.stamina,stamina-dodgeCost);
    assert.ok(Math.abs(g.dash.x-Math.sin(direction))<1e-10);
    assert.ok(Math.abs(g.dash.y+Math.cos(direction))<1e-10);
    assert.ok(g.timers.evade>0);
    const saved=JSON.parse(JSON.stringify(g.p.dodgeState));
    assert.equal(saved.x,g.dash.x);
    assert.equal(saved.y,g.dash.y);
  }
}
