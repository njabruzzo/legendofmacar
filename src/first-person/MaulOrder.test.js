'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

// Both combatants have one HP. A later maul impact cannot erase the
// incoming blow or a cast that was already released earlier in this tick.
function duel(ticks,wind,kind='melee'){
  const g=new Expedition(book,null,()=>.99);
  g.mobs=[];g.spawn(0,['orc'],false);g.s.scout=0;
  const m=g.mobs[0],{x,y}=g.p;
  Object.assign(m,{x,y:y-1.6,sx:x,sy:y-1.6,hp:1});
  g.s.party[0].hp=1;
  g.strike();
  assert.equal(g.pendingStrike.target,m);
  g.pendingStrike.remaining=.012;
  if(kind==='bolt'){
    g.shots.push({owner:m,x,y:y-.52-5.5*wind,z:1,vx:0,vy:5.5,life:1});
  }else Object.assign(m,{wind,aim:Math.PI,attack:kind==='cast'?'Cast':'Sweep',casting:kind==='cast'});
  for(const dt of ticks)g.tick(dt);
  assert.equal(g.pendingStrike,null);
  return [g.s.dead,g.s.kills,g.shots.length,m.hits];
}
for(const [kind,wind,expected] of [
  ['melee',.003,[true,0,0,1]],
  ['melee',.012,[false,1,0,0]],
  ['melee',.017,[false,1,0,0]],
  ['cast',.003,[false,1,1,1]],
  ['cast',.017,[false,1,0,0]],
  ['bolt',.003,[true,0,0,0]],
  ['bolt',.017,[true,1,0,0]]
]){
  for(const ticks of [[.02],[.005,.009,.006]]){
    assert.deepEqual(duel(ticks,wind,kind),expected,kind+' at '+wind+' with ticks '+ticks);
  }
}
