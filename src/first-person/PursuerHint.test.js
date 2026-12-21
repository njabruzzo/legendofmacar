'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Find a pursuer outside the reticle, touch='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  g.tick=()=>{};
  g.mobs=[];
  g.spawn(0,['orc','orc'],false);
  const [near,far]=g.mobs;
  const {x,y}=g.p;
  Object.assign(near,{mode:'chase',x:x-2,y});
  Object.assign(far,{mode:'chase',x:x+3,y});
  g.s.combat={round:1};
  const hint=()=>{frame(90);return elements.hint.innerHTML;};
  assert.match(hint(),/Turn left/);
  near.mode='idle';
  assert.match(hint(),/Turn right/);
  Object.assign(far,{x,y:y+1.5});
  assert.match(hint(),/Turn around/);
  far.wind=.4;far.attack='Sweep';far.duration=.58;far.aim=0;
  assert.doesNotMatch(hint(),/Turn around/);
  assert.match(elements.focus.innerHTML,/Behind/);
  far.wind=0;
  g.world.clear=()=>false;
  assert.doesNotMatch(hint(),/Turn around/);
});
for(const coarse of [false,true])test('Pursuer at the exact Rune limit still gives a turn cue, touch='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  g.tick=()=>{};
  g.mobs=[];
  g.spawn(0,['orc'],false);
  const [foe]=g.mobs;
  const {x,y}=g.p;
  g.p.yaw=0;
  g.world.clear=()=>true;
  g.s.combat={round:1};
  Object.assign(foe,{mode:'chase',x,y:y+g.runeReach});
  frame(90);
  assert.match(elements.hint.innerHTML,/Turn around.*14\.0 m/);
  g.p.yaw=Math.PI;
  assert.equal(g.aim(g.runeReach),foe);
  g.p.yaw=0;
  foe.y+=.01;
  frame(90);
  assert.doesNotMatch(elements.hint.innerHTML,/Turn around/);
});

for(const coarse of [false,true])test('Vertical aim cue returns a visible pursuer to the reticle, touch='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  g.tick=()=>{};
  g.mobs=[];
  g.spawn(0,['orc'],false);
  const [foe]=g.mobs;
  g.p.yaw=0;
  g.world.clear=()=>true;
  g.s.combat={round:1};
  Object.assign(foe,{mode:'chase',x:g.p.x,y:g.p.y-5});
  for(const [pitch,expected] of [[1,/Aim down/],[-1,/Aim up/]]){
    g.p.pitch=pitch;
    frame(90);
    assert.match(elements.hint.innerHTML,expected);
    g.p.pitch=0;
    frame(90);
    assert.equal(g.aim(g.runeReach),foe);
    assert.doesNotMatch(elements.hint.innerHTML,/Aim down|Aim up/);
  }
});

for(const coarse of [false,true])test('Close tracking does not suggest a strike above the target, touch='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  g.tick=()=>{};
  g.mobs=[];
  g.spawn(0,['orc'],false);
  const [foe]=g.mobs;
  g.world.clear=()=>true;
  g.s.combat={round:1};
  for(const distance of [2,2.9]){
    Object.assign(foe,{mode:'chase',x:g.p.x,y:g.p.y-distance});
    g.p.yaw=0;
    g.p.pitch=.8;
    frame(90);
    assert.equal(g.encounterTarget(),foe);
    assert.equal(g.aim(g.runeReach),null);
    assert.match(elements.hint.innerHTML,/Aim down/);
    g.p.pitch=0;
    frame(90);
    assert.equal(g.aim(g.runeReach),foe);
    assert.doesNotMatch(elements.hint.innerHTML,/Aim down/);
  }
});
