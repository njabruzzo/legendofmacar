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

for(const hz of [50,60,90,120,144,240])test('Companion strikes before a lethal dose count at '+hz+' Hz',()=>{
  for(const ally of [1,2,3,4])for(const poison of [.009,2.009])for(const contact of [.005,.009,.012]){
    const g=new Expedition(book,null,()=>.95);
    g.mobs=[];g.spawn(0,['goblin'],false);
    g.s.scout=ally;g.s.party[ally].up=true;g.s.party[0].hp=1;
    const m=g.mobs[0],{x,y}=g.p;
    Object.assign(m,{x,y:y-1.8,sx:x,sy:y-1.8,hp:1});
    g.alert(0);m.cd=10;
    g.s.combat.kin=[0,0,0,0,0];
    g.s.combat.prayer=10; // Talpor attacks instead of healing.
    g.tick(.005);
    const a=g.company[0];
    assert.equal(a.enemy,m);
    a.wind=contact;
    g.timers.poison=poison;
    for(let i=0;i<hz*.05;i++)g.tick(1/hz);
    assert(g.s.dead);
    assert.equal(g.s.kills,contact<.009?1:0,'ally '+ally+', contact '+contact+', poison '+poison);
  }
});
