'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('The Eye only prompts a shot with a target, coarse='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
  const eye=g.tyrant;
  g.s.ix=eye.ix;
  g.mobs=[eye];
  Object.assign(g.p,{x:eye.x,y:eye.y+5,yaw:0});
  g.alert(eye.ix);
  frame(75);
  const hint=()=>elements.hint.innerHTML;
  assert.match(hint(),/Magic blocked/);
  g.setGaze(eye,false);
  frame(9);
  assert.match(hint(),/Eye shut · Cast now/);
  assert.doesNotMatch(elements.game.className,/suppressed/);
  g.p.yaw=Math.PI;
  frame(9);
  assert.equal(g.aim(g.runeReach,.35),null);
  assert.match(hint(),/↓ Aim at the Eye/);
  assert.doesNotMatch(hint(),/Cast now/);
  g.p.yaw=0;
  frame(9);
  assert.match(hint(),/Eye shut · Cast now/);
  for(const [pitch,action] of [[1,'Aim down'],[-1,'Aim up']]){
    g.p.pitch=pitch;
    frame(9);
    assert.equal(g.aim(g.runeReach,.35),null);
    assert.ok(hint().includes('Eye shut · '+action),hint());
    g.p.pitch=0;
    frame(9);
    assert.match(hint(),/Eye shut · Cast now/);
  }
  g.setGaze(eye,true);
  frame(9);
  assert.match(hint(),/Magic blocked/);
  assert.match(elements.game.className,/suppressed/);
});

for(const coarse of [false,true])test('Gaze only recommends a ready maul strike in reach, coarse='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
  const eye=g.tyrant;
  g.s.ix=eye.ix;
  g.mobs=[eye];
  Object.assign(g.p,{x:eye.x,y:eye.y+5,yaw:0});
  g.alert(eye.ix);
  const hint=()=>{frame(16);return elements.hint.innerHTML;};
  frame(75);
  assert.match(hint(),/Magic blocked · Flank or wait for a blink/);
  g.p.y=eye.y+2;
  assert.match(hint(),/Strike or flank/);
  g.p.yaw=Math.PI;
  assert.doesNotMatch(hint(),/Strike/);
  g.p.yaw=0;
  g.timers.regen=1;
  g.p.stamina=8;
  assert.doesNotMatch(hint(),/Strike/);
  g.p.stamina=9;
  g.timers.swing=.25;
  assert.doesNotMatch(hint(),/Strike/);
  g.timers.swing=0;
  assert.match(hint(),/Strike or flank/);
});

test('A suppressed HUD refresh shares one maul scan with the reticle',async()=>{
  const {game:g,elements,frame}=await boot();
  for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
  const eye=g.tyrant;
  g.s.ix=eye.ix;
  Object.assign(g.p,{x:eye.x,y:eye.y+2,yaw:0});
  g.alert(eye.ix);
  const scan=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(g),'maulTarget').get;
  let scans=0;
  Object.defineProperty(g,'maulTarget',{get(){scans++;return scan.call(g);}});
  frame(75);
  assert.match(elements.hint.innerHTML,/Strike or flank/);
  assert.equal(scans,1);
  g.p.yaw=Math.PI;
  frame(75);
  assert.doesNotMatch(elements.hint.innerHTML,/Strike/);
  assert.equal(scans,2);
});

for(const coarse of [false,true])test('Cover blocks the blink shot until Macar steps clear, touch='+coarse,async()=>{
  const {game:g,frame,elements}=await boot({coarse});
  for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
  const eye=g.tyrant;
  g.s.ix=eye.ix;
  g.mobs=[eye];
  g.alert(eye.ix);
  g.setGaze(eye,false);
  g.tick=()=>{};
  Object.assign(g.p,{x:20.865,y:-3.829,yaw:3.84,pitch:0});
  assert.ok(g.world.free(g.p.x,g.p.y,.29));
  assert.ok(!g.world.clear(g.p,eye));
  frame(90);
  assert.match(elements.hint.innerHTML,/Eye shut · Find a clear shot/);
  assert.equal(g.aim(g.runeReach),null);
  Object.assign(g.p,{x:eye.x,y:eye.y+5,yaw:0});
  frame(9);
  assert.equal(g.aim(g.runeReach),eye);
  assert.match(elements.hint.innerHTML,/Eye shut · Cast now/);
});

for(const coarse of [false,true])test('A blink respects the duergar lock and incoming ray, touch='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
  const eye=g.tyrant,guard=g.mobs.find(m=>m.ix===eye.ix&&m.key==='duergar');
  g.s.ix=eye.ix;
  Object.assign(g.p,{x:guard.x,y:guard.y+2.6,yaw:0,pitch:1.05});
  g.alert(eye.ix);
  g.setGaze(eye,false);
  g.tick=()=>{};
  g.toggleLock();
  const hint=()=>{frame(90);return elements.hint.innerHTML;};
  assert.equal(g.locked,guard);
  assert.equal(g.runeTarget(),null);
  assert.match(hint(),/Eye shut · Tracking · Wait to cast/);
  g.shots=[{x:g.p.x,y:g.p.y-1,z:1,vx:0,vy:5,life:1,owner:eye}];
  assert.match(hint(),/Eye shut · Block or dodge/);
  g.shots=[];
  for(let i=0;i<18;i++)g.track(.02);
  assert.equal(g.runeTarget(),guard);
  assert.match(hint(),/Eye shut · Cast now/);
  // Back through the south passage, beyond rune reach but still in lock range.
  Object.assign(g.p,{x:15,y:15});
  g.s.ix=g.world.cell(15,15).ix;
  assert(g.world.free(15,15,.32)&&g.world.clear(g.p,guard));
  g.track(.02);
  assert.equal(g.locked,guard);
  assert.equal(g.runeTarget(),null);
  assert.match(hint(),/Eye shut · Move within 14 m/);
});
