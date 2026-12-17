'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [true,false])test('Gaze cues track flanks, blinks and empty runes, coarse='+coarse,async()=>{
  const {game:g,frame,elements}=await boot({coarse});
  let gaze={open:true,duration:2,remaining:1},blocked=true;
  Object.defineProperties(g,{
    eyeGaze:{get:()=>gaze},
    suppressed:{get:()=>blocked}
  });
  function hint(){frame(70);return elements.hint.innerHTML;}
  assert.match(hint(),/Magic blocked · Strike or flank.*width:50%/);
  blocked=false;
  assert.match(hint(),/Outside the gaze · Cast now/);
  gaze.open=false;
  assert.match(hint(),/Eye shut · Cast now/);
  g.s.focus=0;
  assert.match(hint(),/restore a rune/);
  gaze=null;
  assert.doesNotMatch(hint(),/Eye shut|Magic blocked|restore a rune/);
});
