'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {bearing,dist,angle}=require('./Underworld');

function byBowl(floor=1){
  const g=fresh(482);
  for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=6;
  g.s.focus=1;
  const crystal=g.area.crystals[0],bowl=g.area.props.find(o=>o.brazier);
  Object.assign(g.p,{x:bowl.x,y:bowl.y+1.5,pitch:-.09});
  g.p.yaw=bearing(g.p,crystal);
  assert(g.world.free(g.p.x,g.p.y,.33));
  assert(g.canReachProp(bowl)&&!g.aimedAtBowl(bowl,Math.abs(angle(g.p.yaw-bearing(g.p,bowl)))));
  assert(dist(g.p,crystal)>7&&g.aimedDistantProp(crystal,Infinity)&&g.sightsStone(crystal,0,0,1.5));
  return {g,crystal,bowl};
}

function draw(g){
  assert.equal(g.nearby()?.act,'brazier');
  g.command('use');
  assert.equal(g.s.focus,2);
  assert(g.floor.spentBraziers[6]);
}

test('Froren’s Workshop · sighting the distant west crystal leaves both bowls charged',()=>{
  const {g}=byBowl();
  assert(!g.s.combat&&!g.approach());
  const target=g.nearby();
  g.command('use');
  assert.equal(g.s.focus,1);
  assert(!g.floor.spentBraziers?.[6]);
  assert.equal(target,null);
});

test('Froren’s Workshop · turning to the bowl at the same pitch draws one rune',()=>{
  const {g,bowl}=byBowl();
  g.p.yaw=bearing(g.p,bowl);
  assert(g.aimedAtBowl(bowl,0));
  draw(g);
});

test('Froren’s Workshop · level aim retains the assisted rune draw',()=>{
  const {g}=byBowl();
  g.p.pitch=0;
  draw(g);
});

test('Froren’s Workshop · close crystal reveals the dig site without draining either bowl',()=>{
  const {g,crystal}=byBowl();
  Object.assign(g.p,{x:crystal.x+1.6,y:crystal.y});
  g.p.yaw=bearing(g.p,crystal);
  assert(g.world.free(g.p.x,g.p.y,.33));
  assert.equal(g.nearby()?.act,'stone');
  g.command('use');
  assert.deepEqual(g.fx.stone,{ix:1,kind:'dig'});
  assert.equal(g.s.focus,1);
  assert(!g.floor.spentBraziers?.[6]);
});

test('Beetle East · assisted rune draw stays available during combat',()=>{
  const {g}=byBowl(6);
  for(let i=0;i<8&&!g.s.combat;i++)g.tick(.025);
  assert(g.s.combat);
  draw(g);
});
