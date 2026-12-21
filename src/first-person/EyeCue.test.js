'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [true,false])test('Gaze cues track flanks, blinks and empty runes, coarse='+coarse,async()=>{
  const {game:g,frame,elements}=await boot({coarse});
  for(let n=2;n<=8;n++){g.floor.lever=true;g.command('travel',n);}
  const eye=g.tyrant;
  g.s.ix=eye.ix;
  Object.assign(g.p,{x:eye.x,y:eye.y+2,yaw:0});
  g.alert(eye.ix);
  function hint(){frame(70);return elements.hint.innerHTML;}
  assert.match(hint(),/Magic blocked · Strike or flank/);
  assert.match(elements.game.className,/suppressed/);
  Object.assign(g.p,{x:eye.x-2,y:eye.y,yaw:Math.PI/2});
  assert.match(hint(),/Outside the gaze · Cast now/);
  assert.doesNotMatch(elements.game.className,/suppressed/);
  g.setGaze(eye,false);
  assert.match(hint(),/Eye shut · Cast now/);
  g.s.focus=0;
  assert.match(hint(),/restore a rune/);
  eye.hp=0;
  g.cleanup();
  assert.doesNotMatch(hint(),/Eye shut|Magic blocked|Outside the gaze/);
});

for(const coarse of [false,true])for(const flank of [false,true])test(
  'Bite breaks guard before rune recovery, touch='+coarse+', flank='+flank,async()=>{
  const {game:g,frame,elements}=await boot({coarse});
  for(let n=2;n<=8;n++){g.floor.lever=true;g.command('travel',n);}
  const eye=g.tyrant;
  g.s.ix=eye.ix;
  g.mobs=[eye];
  Object.assign(g.p,{x:eye.x,y:eye.y+2,yaw:0});
  g.alert(eye.ix);
  frame(75);
  if(flank)Object.assign(g.p,{x:eye.x-2,y:eye.y,yaw:Math.PI/2});
  else g.setGaze(eye,false);
  g.s.focus=0;
  g.p.stamina=8;
  g.timers.regen=1;
  g.guarding=true;
  g.roll=()=>1;
  Object.assign(eye,{attack:'Bite',cd:5});
  g.receive(eye);
  frame(16);
  assert(g.timers.stun>0&&!g.canDodge&&!g.suppressed);
  assert.match(elements.hint.innerHTML,flank?/Gaze clear · Guard broken · Step clear/:/Eye shut · Guard broken · Step clear/);
  assert.doesNotMatch(elements.hint.innerHTML,/hit or block/i);
  for(let i=0;i<34;i++)frame(16);
  assert.equal(g.timers.stun,0);
  assert.match(elements.hint.innerHTML,/restore a rune/);
});
