'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

function startPrayer(){
  const g=fresh();
  g.s.party[4].up=true;
  g.s.scout=4;
  g.rally();
  g.mobs=[];
  g.spawn(0,['orc'],false);
  Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-3,mode:'chase'});
  g.s.combat={round:0,kin:[0,0,0,0,0]};
  const hero=g.s.party[0];
  hero.hp=Math.floor(hero.max*.5);
  g.scoutStep(.02);
  g.kinStep(.02);
  const actor=g.company.find(a=>a.ally===4);
  assert(actor.restore&&actor.wind>0);
  g.heal(0,hero.max);
  return {g,actor,hero};
}

test('Healing during prayer windup preserves the next prayer when everyone is healthy',()=>{
  const {g,actor,hero}=startPrayer();
  g.kinStep(actor.wind);
  assert(!g.s.combat.prayer);
  assert(!g.fx.kin);
  assert(!g.s.log.some(line=>line.includes('heals Macar +0')));
  hero.hp=5;
  for(let i=0;i<100;i++)g.kinStep(.02);
  assert(hero.hp>5&&g.s.combat.prayer>0);
});

test('Prayer still reaches another wounded brother when Macar recovers',()=>{
  const {g,actor}=startPrayer();
  const talpor=g.s.party[4];
  talpor.hp-=2;
  g.kinStep(actor.wind);
  assert.equal(talpor.hp,talpor.max);
  assert(g.s.combat.prayer>0);
});
