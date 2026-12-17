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
