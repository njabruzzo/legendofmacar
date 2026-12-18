'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const hz of [30,60,120,240])test('A lethal dose respects committed maul contact at '+hz+' Hz',()=>{
  for(const forward of [0,1])for(const poison of [.012,2.012])for(const contact of [.005,.012,.015]){
    const g=new Expedition(book,null,()=>.99);
    g.mobs=[];
    g.spawn(0,['orc'],false);
    g.s.scout=0;
    const m=g.mobs[0],{x,y}=g.p;
    Object.assign(m,{x,y:y-1.6,sx:x,sy:y-1.6,hp:1});
    g.s.party[0].hp=1;
    g.strike();
    assert.equal(g.pendingStrike.target,m);
    g.pendingStrike.remaining=contact;
    g.timers.poison=poison;
    for(let i=0;i<hz*.05;i++)g.tick(1/hz,{forward});
    assert(g.s.dead);
    assert.equal(g.s.kills,contact<.012?1:0,'contact '+contact+', poison '+poison+', forward '+forward);
    assert.equal(g.pendingStrike,null);
  }
});
