'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [effect,risk,warning] of [
  ['galleryStrike','galleryDanger',/Step out of the circle.*width:50%/],
  ['dragonBreath','breathDanger',/Dragon fire · Sidestep or dodge.*width:50%/]
])for(const coarse of [false,true])test(effect+' survives a turn and a second threat, coarse='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  // Isolate the HUD from enemy timers and stage an overlapping strike.
  let mark={remaining:.8,duration:1.6},danger=true;
  Object.defineProperties(g,{
    [effect]:{get:()=>mark},
    [risk]:{get:()=>danger}
  });
  g.incoming=()=>({sector:4,attack:'Slam',progress:.4,seconds:.3});
  g.kinCue={caption:'Follow me',until:g.time+5};
  frame(70);
  assert.match(elements.hint.innerHTML,warning);
  assert.match(elements.focus.innerHTML,/Behind · Slam/);
  g.face(Math.PI);
  danger=false;
  mark.remaining=.4;
  frame(70);
  assert.match(elements.hint.innerHTML,/Stay clear.*width:75%/);
  assert.match(elements.focus.innerHTML,/Behind · Slam/);
  mark=null;
  frame(70);
  assert.equal(elements.hint.innerHTML,'Follow me');
});

for(const coarse of [false,true])test('Lightning points out of danger only along a clear exit, coarse='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  g.p.yaw=0;
  const mark={x:g.p.x,y:g.p.y,radius:1.5,remaining:.8,duration:1.6};
  Object.defineProperties(g,{galleryStrike:{get:()=>mark},galleryDanger:{get:()=>true}});
  let wall=false;
  g.world.free=(x,y)=>!wall||x<g.p.x+.4;
  const hint=()=>{frame(70);return elements.hint.innerHTML;};
  assert.doesNotMatch(hint(),/[↑↗→↘↓↙←↖]/);
  mark.x-=.5;
  assert.match(hint(),/Step out of the circle →/);
  g.face(Math.PI/2);
  assert.match(hint(),/Step out of the circle ↑/);
  wall=true;
  assert.doesNotMatch(hint(),/↑/);
  wall=false;
  g.areaProtection=()=>'evade';
  assert.match(hint(),/Lightning · Dodging/);
  assert.doesNotMatch(hint(),/↑/);
});

for(const coarse of [false,true])test('Lightning only calls for an immediately effective dodge, coarse='+coarse,async()=>{
  const {game:g,elements,frame,listeners}=await boot({coarse});
  const mark={x:g.p.x,y:g.p.y,radius:1.6,remaining:.27,duration:1.6};
  Object.defineProperties(g,{galleryStrike:{get:()=>mark},galleryDanger:{get:()=>true}});
  const hint=()=>{frame(70);return elements.hint.innerHTML;};
  assert.match(hint(),/Step out/);
  mark.remaining=.26;
  g.timers.regen=1;
  g.p.stamina=21;
  assert.match(hint(),/Step out/);
  g.p.stamina=22;
  assert.match(hint(),/Lightning · Dodge now/);
  if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'dodge'}})},detail:1});
  else listeners.keydown({key:' ',preventDefault(){}});
  assert.equal(g.p.stamina,0);
  assert.equal(g.areaProtection(mark),'evade');
  mark.remaining=.19;
  assert.match(hint(),/Lightning · Dodging/);
});

for(const [effect,risk,label] of [
  ['galleryStrike','galleryDanger',/Lightning · Step out of the circle/],
  ['dragonBreath','breathDanger',/Dragon fire · Sidestep/],
  ['emberFlare','flareDanger',/Flare · .*reach water/]
])test(effect+' stays playable with a cached world missing dodge timing',async()=>{
  const {game:g,elements,frame}=await boot();
  g.canDodgeThrough=undefined;
  const mark={x:g.p.x,y:g.p.y,radius:1.6,remaining:.12,duration:1.6};
  Object.defineProperties(g,{[effect]:{get:()=>mark},[risk]:{get:()=>true}});
  frame(70);
  assert.match(elements.hint.innerHTML,label);
  frame(70);
  assert.doesNotMatch(elements.hint.innerHTML,/Dodge now/);
});
