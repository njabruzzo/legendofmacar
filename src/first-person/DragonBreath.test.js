'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function entrance(rng=()=>.5){
  const g=new Expedition(book,null,rng);
  for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=3;
  return g;
}
function lair(rng){
  const g=entrance(rng);
  Object.assign(g.p,{x:32,y:5,yaw:0});
  g.guidance();
  return g;
}
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
function advance(g,count,hz=50,input={}){
  for(let i=0;i<count;i++)g.tick(1/hz,input);
}

for(const hz of [30,50,60,120])test('Opening breath holds aim and allows either sidestep at '+hz+' Hz',()=>{
  for(const side of [-1,0,1]){
    const g=lair(),hero=g.s.party[0],hp=hero.hp;
    assert.ok(g.breathReady);
    g.tick(1/hz);
    assert.ok(g.fx.breathCast&&g.breathDanger);
    const {x,y,yaw,remaining}=g.dragonBreath;
    assert.equal(remaining,1.4);
    advance(g,hz*.6,hz);
    advance(g,hz*.8-1,hz,{side});
    assert.equal(g.dragonBreath.yaw,yaw);
    assert.equal(g.dragon.x,x);
    assert.equal(g.dragon.y,y);
    assert.equal(g.breathDanger,side===0);
    assert.equal(hero.hp,hp);
    g.tick(1/hz);
    assert.equal(g.dragonBreath,null);
    assert.ok(g.fx.breathImpact);
    assert.equal(hero.hp,hp-(side?0:33));
    advance(g,Math.ceil(.4*hz),hz);
    assert.equal(g.dragonImpact,null);
    assert.equal(hero.hp,hp-(side?0:33));
  }
});

test('Current HP determines damage, and a failed save takes all of it',()=>{
  const g=lair(()=>.01);
  g.face(bearing(g.p,g.dragon));
  g.command('power',0);
  const hp=g.dragon.hp;
  assert.ok(g.breathDanger&&hp<66);
  advance(g,70);
  assert.equal(g.fx.hurt,hp);
  assert.match(g.s.log[0],/Breath save 1 vs 9/);
});

test('Cover blocks the cone even inside its projected footprint',()=>{
  const g=lair(),behind={x:36,y:5};
  const cone={x:g.dragon.x,y:g.dragon.y,length:18,mouth:1,width:6,yaw:bearing(g.dragon,behind)};
  assert.ok(g.world.free(behind.x,behind.y));
  assert.ok(g.inBreath({x:34.12,y:1},cone));
  assert.ok(!g.inBreath(behind,cone));
  cone.yaw=Math.PI;
  assert.ok(!g.inBreath({x:cone.x,y:-1},cone));
  assert.ok(!g.inBreath({x:cone.x+.5,y:0},cone));
});

test('Late dodge covers impact even when still on the centreline',()=>{
  const g=lair();
  g.alert(3);
  advance(g,69);
  g.command('dodge',{side:0,forward:-1});
  g.tick(.05);
  assert.ok(g.fx.breathImpact&&g.inBreath(g.p,g.dragonImpact));
  assert.ok(!g.fx.hurt);
});

test('A committed breath survives saving, restores escape time and never doubles a windup',()=>{
  const g=lair();
  g.alert(3);
  advance(g,69);
  Object.assign(g.dragon,{wind:.01,casting:true});
  Object.assign(g.dragonBreath,{width:200,x:-100});
  const h=reload(g);
  assert.ok(h.breathDanger);
  assert.equal(h.dragonBreath.width,6);
  assert.equal(h.dragon.wind,0);
  assert.equal(h.dragonBreath.remaining,.9);
  advance(h,45,50,{side:1});
  assert.ok(h.fx.breathImpact&&!h.fx.hurt);
  const after=reload(h);
  assert.equal(after.dragonBreath,null);
  assert.equal(after.dragon.breathsUsed,1);
  assert.ok(!after.breathReady);
});

test('Retreat cannot bypass cooldown or the daily cap',()=>{
  const g=lair();
  for(let n=1;n<=3;n++){
    g.alert(3);
    assert.equal(g.dragon.breathsUsed,n);
    g.breathStep(1.4,{shield:3});
    g.dragon.mode='return';
    assert.ok(!g.breathReady);
    g.dragon.breathCooldown=0;
    assert.equal(g.breathReady,n<3);
  }
  const h=reload(g);
  assert.ok(!h.breathReady);
  h.s.days++;
  h.alert(3);
  assert.equal(h.dragon.breathsUsed,1);
  assert.ok(h.dragonBreath);
});

test('Fire reaches exposed kin and hounds, sparing fire giants, with losses capped to HP',()=>{
  const g=lair(),hound=g.mobs.find(m=>m.key==='hellHound'),giant=g.mobs.find(m=>m.key==='firegiant');
  const hp=giant.hp,q={x:33.32,y:1};
  g.alert(3);
  Object.assign(hound,q);
  Object.assign(giant,q);
  Object.assign(g.s.party[1],{hp:3,up:true});
  g.company=[{ally:1,...q}];
  g.breathStep(1.4,{evade:2});
  assert.equal(g.s.party[1].hp,0);
  assert.equal(g.fx.hurt,3);
  assert.equal(giant.hp,hp);
  assert.ok(hound.hp<=0);
  const xp=g.s.xp;
  g.cleanup();
  assert.equal(g.s.xp,xp);
});

test('Interrupting or killing the dragon cancels its opening attack',()=>{
  for(const kill of [true,false]){
    const g=lair();
    g.alert(3);
    if(kill){g.dragon.hp=0;g.cleanup();}
    else{
      g.s.party[2].up=true;
      g.face(bearing(g.p,g.dragon));
      g.command('power',2);
    }
    assert.equal(g.dragonBreath,null);
    advance(g,70);
    assert.ok(!g.fx.breathImpact);
  }
});

test('A broken warning cannot freeze the dragon in place or fire without warning',()=>{
  const g=lair();
  g.alert(3);
  g.dragonBreath.remaining='invalid';
  const h=reload(g);
  assert.equal(h.dragonBreath,null);
  advance(h,50);
  assert.ok(!h.fx.breathImpact);
  assert.ok(h.dragon.wind>0||h.dragon.walking);
});

test('A shield that expires after impact protects the party for that contact',()=>{
  const g=lair();
  g.alert(3);
  advance(g,69);
  g.timers.shield=.021;
  g.tick(.05);
  assert.ok(g.fx.breathImpact&&!g.fx.hurt);
  assert.equal(g.timers.shield,0);
});

for(const hz of [30,50,60,90,120,144,240])test('Dragon checks breath on the frame Macar enters range at '+hz+' Hz',()=>{
  for(const extra of [0,.0001]){
    const g=entrance();
    g.guidance();
    Object.assign(g.dragon,{breathCooldown:.5+extra,breathsUsed:1,breathDay:g.s.days});
    advance(g,hz/2-1,hz);
    Object.assign(g.p,{x:32,y:5,yaw:0});
    g.tick(1/hz);
    assert.equal(!!g.dragonBreath,extra===0);
    assert.equal(g.dragon.mode,'chase');
  }
});

for(const hz of [30,60,120])test('Dragon settles on a restored breath heading at '+hz+' Hz',()=>{
  const g=lair();
  g.alert(3);
  g.dragon.yaw=0;
  g.dragonBreath.yaw=2e18;
  const h=reload(g);
  const heading=Math.atan2(Math.sin(h.dragonBreath.yaw),Math.cos(h.dragonBreath.yaw));
  const danger=h.breathDanger;
  advance(h,hz/2,hz);
  assert.ok(Math.abs(h.dragon.yaw-heading)<1e-8);
  advance(h,hz/2,hz);
  assert.ok(Math.abs(h.dragon.yaw-heading)<1e-8);
  assert.equal(h.breathDanger,danger);
  assert.equal(h.dragon.breathsUsed,1);
});
