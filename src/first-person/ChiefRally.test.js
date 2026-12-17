'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function lair(rng=()=>.5){
  const g=new Expedition(book,null,rng);
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=g.chief.ix;
  Object.assign(g.p,{x:32,y:37.4,yaw:0});
  g.guidance();
  return g;
}
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
function advance(g,count,hz=50,input={}){
  for(let i=0;i<count;i++)g.tick(1/hz,input);
}

for(const hz of [30,50,60,120])test('One roar, a one-second Bless and six rounds of accuracy at '+hz+' Hz',()=>{
  const g=lair(()=>.41);
  g.alert(g.chief.ix);
  assert.ok(g.fx.roar);
  assert.equal(g.chief.roar,.8);
  assert.equal(g.shaman.blessCast,0);
  advance(g,hz*.8,hz);
  assert.equal(g.chief.roar,0);
  assert.equal(g.shaman.blessCast,1);
  assert.equal(g.timers.stun,0);
  advance(g,hz-1,hz);
  assert.ok(!g.chief.blessed);
  g.tick(1/hz);
  assert.ok(g.fx.bless);
  assert.equal(g.chiefRally,null);
  assert.ok(g.floor.foes[g.chief.ix].every(m=>m.blessed===6));
  assert.equal(g.receive(g.chief),'hit'); // 9 + 7 vs AC 16.
  assert.match(g.s.log[0],/9 \+ 7/);
  advance(g,6*hz-1,hz);
  assert.ok(g.chief.blessed>0);
  assert.equal(g.receive(g.chief,false,g.chief,1/hz),'miss');
  g.tick(1/hz);
  assert.equal(g.chief.blessed,0);
  assert.equal(g.receive(g.chief),'miss');
  assert.match(g.s.log[0],/9 \+ 6/);
});

test('From each hall the player can single out the shaman without hitting both leaders',()=>{
  for(const [x,y] of [[0,1],[1,0],[0,-1],[-1,0]]){
    const g=lair();
    Object.assign(g.p,{x:32+10*x,y:32+10*y,yaw:bearing({x,y},{x:0,y:0})});
    for(let i=0;i<100&&!g.chiefRally;i++)g.tick(.02,{forward:1});
    assert.ok(g.fx.roar);
    assert.ok(dist(g.chief,g.shaman)>4.5);
    g.face(bearing(g.p,g.shaman)-g.p.yaw);
    assert.equal(g.aim(14),g.shaman);
    g.command('power',0);
    assert.ok(g.fx.blessBroken);
    assert.equal(g.chiefRally,null);
    assert.equal(g.chief.hp,33);
    assert.ok(g.shaman.hp<32);
    advance(g,100);
    assert.ok(!g.shaman.wind&&!g.chief.blessed);
  }
});

test('Aimed maul contact wins a tie, a late strike and a miss leave Bless intact',()=>{
  for(const [delay,roll,breaks] of [[80,.9,true],[81,.9,false],[80,.01,false]]){
    const g=lair(()=>roll);
    Object.assign(g.p,{x:g.shaman.x,y:g.shaman.y+2.1});
    g.alert(g.chief.ix);
    advance(g,delay);
    g.command('attack');
    assert.equal(g.pendingStrike.target,g.shaman);
    advance(g,10);
    assert.equal(!!g.fx.blessBroken,breaks);
    assert.equal(!!g.shaman.blessed,!breaks);
  }
});

test('Splash damage alone does not interrupt the prayer, but Deadeye does',()=>{
  for(const rune of [0,2]){
    const g=lair(),guard=g.floor.foes[g.chief.ix].find(m=>m.key==='orcGuard');
    Object.assign(guard,{x:g.shaman.x+2,y:g.shaman.y+2});
    g.s.party[2].up=true;
    g.face(bearing(g.p,guard));
    assert.equal(g.aim(14),guard);
    g.command('power',rune);
    assert.ok(g.shaman.hp<32);
    assert.equal(!!g.fx.blessBroken,rune===2);
    assert.equal(!!g.chiefRally,rune===0);
  }
});

test('A saved prayer resumes once and the enchantment expires even after a retreat',()=>{
  const g=lair();
  g.alert(g.chief.ix);
  advance(g,60);
  const restored=reload(g);
  assert.equal(restored.shaman.blessCast,g.shaman.blessCast);
  advance(restored,30);
  assert.ok(restored.fx.bless);
  const h=reload(restored);
  assert.equal(h.chief.blessed,6);
  for(const m of h.floor.foes[h.chief.ix])m.mode='return';
  h.alert(h.chief.ix);
  assert.ok(!h.fx.roar&&!h.chiefRally);
  advance(h,300);
  assert.equal(h.chief.blessed,0);
});

test('A dead leader or damaged save cannot strand a chanting shaman',()=>{
  for(const key of ['chief','shaman']){
    const g=lair();
    g.alert(g.chief.ix);
    g[key].hp=0;
    g.cleanup();
    assert.ok(g.fx.blessBroken&&!g.chiefRally);
    assert.equal(reload(g).chiefRally,null);
  }
  const g=lair();
  g.alert(g.chief.ix);
  g.chiefRally.remaining='broken';
  const h=reload(g);
  assert.equal(h.chiefRally,null);
  assert.equal(h.chief.roar,0);
  assert.equal(h.shaman.blessCast,0);
});

test('Only orcs inside the ten-metre prayer receive the blessing',()=>{
  const g=lair(),caster=g.shaman;
  const leader=g.mobs.find(m=>m.key==='orcLeader'),warg=g.mobs.find(m=>m.key==='warg');
  const guard=g.mobs.find(m=>m.key==='orcGuard');
  Object.assign(leader,{x:caster.x+10.1,y:caster.y});
  Object.assign(warg,{x:caster.x+1,y:caster.y});
  Object.assign(guard,{x:caster.x,y:caster.y-3}); // behind the candelabrum
  g.alert(g.chief.ix);
  g.rallyStep(1.8,g.chiefRally);
  assert.equal(caster.blessed,6);
  assert.equal(g.chief.blessed,6);
  assert.ok(!warg.blessed&&!leader.blessed&&!guard.blessed);
});

test('A malformed saved foe key cannot crash restoration or Bless',()=>{
  const g=lair();
  const warg=g.mobs.find(m=>m.key==='warg');
  warg.key=null;
  warg.blessed=2;
  const h=reload(g);
  const unknown=h.mobs.find(m=>m.key===null);
  assert.equal(unknown.blessed,0);
  h.alert(h.chief.ix);
  h.rallyStep(1.8,h.chiefRally);
  assert.equal(unknown.blessed,0);
  assert.equal(h.chief.blessed,6);
});
