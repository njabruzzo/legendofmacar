'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');


for(let rune=0;rune<=4;rune++){
  test('Rune '+rune+' resolves its target set once',()=>{
    const g=new Expedition(book,null,()=>.5);
    g.mobs=[];
    g.spawn(0,['orc','orc','orc','orc'],false);
    const {x,y}=g.p;
    for(const [i,m] of g.mobs.entries())
      Object.assign(m,{x:x+[1,-1,2,0][i],y:y-2,hp:100,max:100});
    for(const hero of g.s.party)hero.up=true;
    g.s.party[0].hp--;
    const aim=g.aim.bind(g);
    let calls=0;
    g.aim=(...args)=>{calls++;return aim(...args);};
    const focus=g.s.focus;
    g.strike(rune);
    assert.equal(g.s.focus,focus-1);
    const hit=rune===1?[3]:rune<3?[3,0,1]:[];
    assert.deepEqual(g.mobs.map(m=>m.hp<100),[0,1,2,3].map(i=>hit.includes(i)));
    assert.equal(calls,hit.length?1:0);
  });
}
for(const rune of [0,1,2])test('Rune '+rune+' skips pending defeats before cleanup',()=>{
  const g=new Expedition(book,null,()=>.5);
  g.mobs=[];
  g.spawn(0,['orc','orc','orc','orc'],false);
  const {x,y}=g.p;
  for(const [i,m] of g.mobs.entries())
    Object.assign(m,{x:x+[0,1,-1,0][i],y:y-(i?2:1),hp:i?100:0,max:100});
  for(const hero of g.s.party)hero.up=true;
  const [fallen,left,right,target]=g.mobs;
  g.toggleLock();
  assert.equal(g.locked===target,true,'Lock the living foe behind the fallen one');
  assert.deepEqual(g.runeTargets(target),[target,left,right]);
  g.strike(rune);
  assert(target.hp<100);
  assert.equal(left.hp<100,rune!==1);
  assert.equal(right.hp<100,rune!==1);
  assert.equal(fallen.hp,0);
});

for(const rune of [0,1,2])test('Rune '+rune+' waits for a tracked enemy crossing another target',()=>{
  const g=new Expedition(book,null,()=>.5);
  g.mobs=[];
  g.spawn(0,['orc','goblin'],false);
  for(const hero of g.s.party)hero.up=true;
  const [orc,goblin]=g.mobs;
  const {x,y}=g.p;
  Object.assign(orc,{x,y:y-5,hp:100,max:100});
  Object.assign(goblin,{x:x+2,y:y-2,hp:100,max:100});
  g.toggleLock();
  assert.equal(g.locked,orc);
  orc.x+=2.5;
  goblin.x=x;
  const focus=g.s.focus;
  g.strike(rune);
  assert.equal(g.s.focus,focus);
  assert.equal(goblin.hp,100);
  assert.equal(g.target,undefined);
  assert.equal(g.strikeDelay,0);
  for(let i=0;i<12;i++)g.track(.02);
  assert.equal(g.target,orc);
  g.strike(rune);
  assert.equal(g.s.focus,focus-1);
  assert.ok(orc.hp<100);
});
