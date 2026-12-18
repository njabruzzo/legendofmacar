'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function lair(rng=()=>.5){
  const g=new Expedition(book,null,rng);
  for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
  const boss=g.mobs.find(m=>m.key==='beholder');g.s.ix=boss.ix;
  Object.assign(g.p,{x:boss.x,y:boss.y+5,yaw:0});
  g.guidance();
  return g;
}
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
function advance(g,count,hz=50,input={}){
  for(let i=0;i<count;i++)g.tick(1/hz,input);
}

for(const hz of [30,50,60,120])test('A full blink permits repeated casts and an eye ray at '+hz+' Hz',()=>{
  const g=lair(),m=g.tyrant;
  g.command('power',0);
  assert.ok(g.fx.suppressed&&g.fx.gazeOpen);
  assert.equal(g.s.focus,3);
  assert.equal(m.hp,m.max);
  advance(g,2*hz-1,hz);
  assert.ok(g.suppressed);
  assert.equal(m.wind,0);
  g.tick(1/hz);
  assert.ok(g.fx.gazeBlink&&!g.suppressed);
  g.command('power',0);
  assert.equal(g.s.focus,2);
  assert.ok(m.hp<m.max);
  advance(g,hz,hz);
  assert.equal(m.outcome,'cast');
  g.command('power',0);
  assert.equal(g.s.focus,1);
  advance(g,hz,hz);
  assert.ok(g.fx.gazeOpen&&g.suppressed);
  g.command('power',0);
  assert.ok(g.fx.suppressed);
  assert.equal(g.s.focus,1);
});

test('Suppression costs no focus, swing time, ward, healing, armor shred or interruption',()=>{
  const g=lair();
  g.s.party.forEach(p=>{p.up=true;});
  const m=g.tyrant,ac=m.ac,hp=--g.s.party[0].hp;
  for(const i of [0,1,2,3,4]){
    g.command('power',i);
    assert.ok(g.fx.suppressed&&!g.fx.magic);
    assert.equal(g.s.focus,3);
    assert.equal(g.timers.swing,0);
    assert.equal(g.timers.shield,0);
    assert.equal(g.s.party[0].hp,hp);
    assert.equal(g.s.combat.round,0);
    assert.equal(m.ac,ac);
    assert.equal(m.hp,m.max);
    assert.ok(m.cd<1);
  }
});

test('Either sidestep beats a fixed near gaze before the first blink',()=>{
  for(const side of [-1,1]){
    const g=lair();
    g.p.y=2.6;
    g.tick(.02);
    const {yaw}=g.eyeGaze;
    advance(g,45,50,{side});
    assert.equal(g.eyeGaze.yaw,yaw);
    assert.ok(!g.suppressed&&g.eyeGaze.open);
    g.face(bearing(g.p,g.tyrant)-g.p.yaw);
    g.command('power',0);
    assert.ok(g.fx.magic);
  }
});

test('The central eye sees a 90 degree sector with a safe rim and pillar cover',()=>{
  const g=lair();
  g.alert(3);
  const cone=g.eyeGaze;
  assert.equal(cone.angle,Math.PI/2);
  assert.equal(cone.length,14);
  assert.ok(g.inGaze({x:cone.x+1.99,y:2},cone));
  assert.ok(!g.inGaze({x:cone.x+2,y:2},cone));
  assert.ok(!g.inGaze({x:cone.x,y:-1},cone));
  assert.ok(g.world.free(20,5));
  assert.ok(!g.inGaze({x:20,y:5},cone));
});

test('Physical strikes and training work while enchanted gear and an existing ward are suppressed',()=>{
  const g=lair(()=>.7);
  g.p.y=2.25;
  g.s.weapon='holy_hammer';g.s.armor='plate';g.s.flags.ring='macar';
  g.command('train','might');
  const ac=g.ac(0),bonus=g.bonus;
  g.timers.shield=4;
  g.command('attack');
  assert.equal(g.ac(0),ac-3);
  assert.equal(g.bonus,bonus-3);
  assert.equal(g.bonus,1);
  assert.notEqual(g.receive(g.tyrant),'ward');
  advance(g,15);
  assert.ok(g.tyrant.hp<g.tyrant.max);
  advance(g,85);
  assert.equal(g.receive(g.tyrant),'ward');
  assert.equal(g.ac(0),ac);
  assert.equal(g.bonus,bonus);
});

test('Reload preserves the aim and phase while rejecting impossible dimensions and timers',()=>{
  const g=lair();
  g.alert(3);
  advance(g,30,50,{side:-1});
  Object.assign(g.eyeGaze,{angle:100,length:100,x:0});
  const h=reload(g);
  assert.equal(h.eyeGaze.angle,Math.PI/2);
  assert.equal(h.eyeGaze.x,h.tyrant.x);
  assert.equal(h.eyeGaze.length,14);
  assert.equal(h.eyeGaze.yaw,g.eyeGaze.yaw);
  advance(h,70);
  const blink=reload(h);
  assert.ok(!blink.eyeGaze.open);
  advance(blink,100);
  assert.ok(blink.suppressed);
  blink.eyeGaze.remaining='broken';
  const repaired=reload(blink);
  assert.equal(repaired.eyeGaze.remaining,2);
  advance(repaired,100);
  assert.ok(!repaired.suppressed);
});

test('Killing the eye immediately frees the player even with a living thrall',()=>{
  const g=lair();
  g.alert(3);
  g.tyrant.hp=0;
  g.cleanup();
  assert.ok(g.s.combat);
  assert.equal(g.eyeGaze,null);
  assert.equal(g.suppressed,false);
  g.face(bearing(g.p,g.floor.foes[3][0]));
  g.command('power',0);
  assert.ok(g.fx.magic);
});
