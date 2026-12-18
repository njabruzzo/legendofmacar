'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');

function preparePrayer(){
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
  return g;
}

function startPrayer(){
  const g=preparePrayer(),hero=g.s.party[0];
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

for(const hz of [30,50,60,90,120,144,240])test('Talpor chooses prayer at the cooldown boundary at '+hz+' Hz',()=>{
  for(const ready of [.4999,.5])for(const wait of [.5,.5001]){
    const g=preparePrayer(),hero=g.s.party[0],hp=hero.hp;
    g.s.combat.kin[4]=ready;
    g.s.combat.prayer=wait;
    for(let i=0;i<hz/2;i++)g.kinStep(1/hz);
    const actor=g.company.find(a=>a.ally===4);
    assert.equal(actor.restore,wait===.5);
    for(let i=0;i<36;i++)g.kinStep(.02);
    assert.equal(hero.hp>hp,wait===.5);
  }
});
