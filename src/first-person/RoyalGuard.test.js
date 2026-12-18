'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function hall(n=10){
  const g=new Expedition(book,null,()=>.5);
  for(let i=2;i<=n;i++){g.floor.lever=true;g.travel(i);}
  g.xp(g.data.pacing.cumulativeXp-g.s.xp);
  for(let i=0;i<3;i++)g.command('train','lore');
  const a=g.world.areas.find(a=>a.boss);
  g.s.ix=a.ix;
  Object.assign(g.p,{x:a.x,y:a.y+5});
  return g;
}
function cast(g,target,rune=0){
  const hp=target.hp;
  g.face(bearing(g.p,target)-g.p.yaw);
  g.command('power',rune);
  assert.ok(g.fx.magic);
  return hp-target.hp;
}
function advance(g,frames,hz=50){
  for(let i=0;i<frames;i++)g.tick(1/hz);
}

test('The King alone wards repeated runes, even when struck through the escort',()=>{
  const g=hall(),[king,escort]=g.floor.foes[g.s.ix];
  const full=10+g.s.lv+6;
  // Keep the escort alive to observe both contacts.
  escort.hp=escort.max=100;
  assert.equal(cast(g,king),full);
  assert.equal(king.runeGuard,1.8);
  assert.equal(escort.runeGuard,undefined);
  advance(g,40);
  const hp=king.hp;
  assert.equal(cast(g,escort),full);
  assert.equal(hp-king.hp,Math.ceil(full/2));
  assert.equal(king.runeGuard,1.8);
  assert.match(g.message,/halved/);
  assert.equal(g.s.focus,1);
});

for(const hz of [30,50,60,120])test('The ward expires at 1.8 seconds at '+hz+' Hz',()=>{
  const g=hall(),king=g.floor.foes[g.s.ix][0];
  const full=cast(g,king);
  advance(g,hz*1.8-1,hz);
  assert.ok(king.runeGuard>0);
  advance(g,1,hz);
  assert.equal(king.runeGuard,0);
  assert.equal(cast(g,king),full);
});

test('A real maul hit breaks the ward and a miss leaves it intact',()=>{
  for(const roll of [.01,.8]){
    const g=hall(),king=g.floor.foes[g.s.ix][0];
    cast(g,king);
    advance(g,40);
    Object.assign(g.p,{x:king.x,y:king.y+1.6,yaw:0});
    g.rng=()=>roll;
    g.command('attack');
    assert.equal(g.pendingStrike.target,king);
    const hp=king.hp;
    advance(g,25);
    assert.equal(king.hp<hp,roll>.5);
    assert.equal(king.runeGuard===0,roll>.5);
  }
});

test('A combat reload preserves remaining time and support powers do not refresh it',()=>{
  const g=hall(),king=g.floor.foes[g.s.ix][0];
  g.s.party[3].up=true;
  cast(g,king);
  advance(g,40);
  const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
  const target=restored.floor.foes[g.s.ix][0];
  assert.equal(target.runeGuard,king.runeGuard);
  assert.equal(cast(restored,target,3),0);
  assert.equal(target.runeGuard,king.runeGuard);
  assert.ok(restored.timers.shield);
});

test('Ember Lord and Goblin King take normal damage on successive casts',()=>{
  for(const n of [6,2]){
    const g=hall(n),boss=g.floor.foes[g.s.ix][0];
    const damage=cast(g,boss);
    advance(g,40);
    assert.equal(cast(g,boss),damage);
    assert.equal(boss.runeGuard,undefined);
  }
});

test('An earlier King swing in the contact frame cannot age the ward twice',()=>{
  for(const wind of [.003,.016])for(const remaining of [.010,.015,.025]){
    const g=hall(),king=g.floor.foes[g.s.ix][0];
    Object.assign(g.p,{x:king.x,y:king.y+2,yaw:0});
    g.rng=()=>.8;
    g.command('attack');
    assert.equal(g.pendingStrike.target,king);
    // The King misses before or after the maul makes contact at 10 ms.
    // Include a ward expiring after contact but inside this 20 ms frame.
    Object.assign(king,{wind,attack:'Slam',aim:0,casting:false,duration:.91,runeGuard:remaining});
    g.pendingStrike.remaining=.010;
    const hp=king.hp;
    g.tick(.020);
    assert(king.hp<hp);
    assert.equal(king.runeGuard,0);
    assert.equal(g.message.includes('Ward broken'),remaining>.010);
  }
});

for(const hz of [30,60,120])test('Riposte reports the broken royal ward at '+hz+' Hz',()=>{
  const g=hall(),king=g.floor.foes[g.s.ix][0];
  cast(g,king);
  advance(g,.8*hz,hz);
  Object.assign(g.p,{x:king.x,y:king.y+1.6,yaw:0});
  king.stagger=1.05;
  const hp=king.hp;
  g.rng=()=>.8;
  g.command('attack');
  assert.equal(g.pendingStrike.target,king);
  for(let i=0;i<hz&&g.pendingStrike;i++)g.tick(1/hz);
  assert.equal(king.runeGuard,0);
  assert.ok(hp>king.hp);
  assert.ok(g.message.includes('Riposte · '+(hp-king.hp)+' damage'));
  assert.match(g.message,/Ward broken/);
});
