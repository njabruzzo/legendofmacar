'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const hz of [30,60,120,240])test('Dragon fire guidance changes on the crossing frame at '+hz+' Hz',async()=>{
  const {game:g,elements,frame}=await boot();
  for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=3;
  Object.assign(g.p,{x:32,y:5,yaw:0});
  g.guidance();
  g.tick(.02);
  frame(70);
  const hint=()=>elements.hint.innerHTML;
  assert.match(hint(),/Dragon fire · Sidestep/);
  g.p.x+=3;
  frame(1000/hz);
  assert(!g.breathDanger);
  assert.match(hint(),/Dragon fire · Stay clear/);
  g.p.x-=3;
  frame(1000/hz);
  assert(g.breathDanger);
  assert.match(hint(),/Dragon fire · Sidestep/);
  g.dragonBreath.remaining=.001;
  frame(1000/hz);
  assert(!g.dragonBreath);
  assert.doesNotMatch(hint(),/Dragon fire/);
});
