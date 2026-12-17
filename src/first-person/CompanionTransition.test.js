'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,angle,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const {kin}=global.Chambers;
function encounter(){
  const g=new Expedition(book,null,()=>.79);
  for(const p of g.s.party)p.up=true;
  g.floor.looted.push(1,2,3,4);
  g.refresh();g.s.scout=1;g.rally();
  g.mobs=[];g.spawn(0,['orc','goblin'],false);
  for(const [i,m] of g.mobs.entries()){
    Object.assign(m,{x:g.p.x+(i?2:-2),y:g.p.y-5,hp:100,mode:'chase'});
  }
  g.s.combat={kin:[0,10,0,10,10]};
  g.scoutStep(0);
  return g;
}
function checkParty(g){
  const visible=g.company.map(a=>a.art).sort();
  assert.deepEqual(visible,g.livingKin().map(i=>kin[i].key).sort());
}

// A new windup must not inherit the previous cast's impact point.
{
  const g=encounter(),archer=g.company.find(a=>a.ally===2);
  g.locked=g.mobs[0];g.kinStep(.02);g.kinStep(archer.duration);
  assert(archer.contact&&archer.recovery);
  g.locked=g.mobs[1];g.kinStep(2.2);
  assert.equal(archer.enemy,g.locked);
  const aim=bearing(archer,g.locked);
  g.locked.mode='return';
  g.kinStep(archer.duration);
  assert(archer.recovery&&!archer.enemy);
  assert.equal(archer.aim,aim);
  assert.equal(archer.contact,null,'An aborted spell must not replay an old beam');
}

// The selected leader falls. A surviving brother should turn from combat
// into the lead in one normal stride, without resurrecting the fallen guide.
for(const hz of [30,60,120]){
  const g=encounter();
  g.kinStep(.01);
  const archer=g.company.find(a=>a.ally===2);
  const aim=archer.aim;
  assert(archer.wind);
  g.wound(1,100);
  for(let i=0;i<hz*.65;i++){
    const yaw=archer.yaw;
    g.scoutStep(1/hz);g.kinStep(1/hz);
    assert(Math.abs(angle(archer.yaw-yaw))<=6/hz+1e-8);
    assert.equal(archer.aim,aim);
    checkParty(g);
  }
  assert(Math.abs(angle(archer.yaw-aim))<1e-8);
  for(const m of g.mobs)m.mode='return';
  g.cleanup();
  assert.equal(g.s.combat,null);
  const before={...archer};
  g.scoutStep(1/hz);
  assert.equal(g.scout?.art,'fendur','A fallen guide must not leave the company leaderless');
  assert.equal(g.s.scout,2);
  assert(dist(before,g.scout)<=4.45/hz+1e-8);
  assert(Math.abs(angle(g.scout.yaw-before.yaw))<=5/hz+1e-8);
  assert(!g.scout.wind&&!g.scout.enemy);
  checkParty(g);
  g.heal(1,15);g.scoutStep(.02);checkParty(g);
  assert.equal(g.scout.art,'fendur');
  g.command('scout',0);g.scoutStep(.02);
  assert(!g.scout&&!g.company.length);
}

// A save taken before the next frame still points at a fallen guide.
{
  const g=encounter();
  for(const m of g.mobs)m.mode='return';
  g.cleanup();
  for(let i=1;i<=4;i++)g.wound(i,100);
  const resumed=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.79);
  assert.equal(resumed.s.scout,null);
  assert(!resumed.scout&&!resumed.company.length);
  resumed.heal(3,10);resumed.scoutStep(.02);
  assert.equal(resumed.scout.art,'orbo');
  checkParty(resumed);
}
console.log('Guide handoff, committed facing, cancelled beams and restored roster passed.');
