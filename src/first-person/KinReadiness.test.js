'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function poisonedDuel(){
  const g=new Expedition(book,null,()=>.95);
  g.mobs=[];
  g.spawn(0,['goblin'],false);
  g.s.scout=4;
  g.s.party[4].up=true;
  g.s.party[0].hp=2;
  const m=g.mobs[0],x=g.p.x,y=g.p.y-1.8;
  Object.assign(m,{x,y,sx:x,sy:y,hp:100,max:100,yaw:Math.PI});
  g.alert(0);
  m.cd=4;
  g.s.combat.kin=[0,0,0,0,.035];
  return g;
}

for(const hz of [50,60,90,120,144,200,240])test('Talpor begins prayer at the saved deadline before lethal poison at '+hz+' Hz',()=>{
  // 35 ms until ready, then 720 ms of prayer. Poison wins exact ties.
  for(const dose of [.76,.755,.75]){
    const duel=poisonedDuel();
    duel.s.poisonSeconds=dose;
    const g=new Expedition(book,JSON.parse(JSON.stringify(duel.combatSnapshot())),()=>.95);
    for(let t=0;t<.8-1e-9;t+=1/hz)g.tick(Math.min(1/hz,.8-t));
    assert.equal(g.s.party[0].hp,dose>.755?5:0,'Dose at '+dose);
    assert.equal(!!g.s.combat.prayer,dose>.755);
  }
});

test('A prayer unlocking after Talpor starts spirit fire cannot change his cast',()=>{
  for(const wait of [.034,.035,.036]){
    const g=poisonedDuel();
    g.s.combat.prayer=wait;
    g.tick(.02);
    g.tick(.02);
    const actor=g.company.find(a=>a.ally===4);
    assert.equal(actor.restore,wait<=.035);
    assert(Math.abs(actor.wind-.715)<1e-9);
  }
});
