'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [true,false])test('Flare cue changes as Macar wades into the refuge, coarse='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  for(let n=2;n<=6;n++){g.floor.lever=true;g.command('travel',n);}
  const lord=g.emberLord,water=g.pool;
  g.s.ix=lord.ix;
  Object.assign(lord,{x:water.x+1.7,y:water.y,hp:1});
  Object.assign(g.p,{x:lord.x,y:lord.y+1.5,yaw:0});
  g.alert(lord.ix);
  g.kindle(lord);
  function hint(){frame(70);return elements.hint.innerHTML;}
  assert.match(hint(),/Back away or reach water/);
  g.p.y+=1.1;
  assert.match(hint(),/Flare · Stay clear/);
  Object.assign(g.p,{x:water.x,y:water.y});
  assert.match(hint(),/Water stops the flare/);
  for(let i=0;i<22;i++)frame(70);
  assert.match(hint(),/Water blocks the Ember Lord/);
  g.p.y+=1.3;
  assert.doesNotMatch(hint(),/Water blocks/);
});

for(const coarse of [true,false])test('Flare does not point through the west wall, coarse='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  for(let n=2;n<=6;n++){g.floor.lever=true;g.command('travel',n);}
  const lord=g.emberLord;
  g.s.ix=lord.ix;
  Object.assign(lord,{x:14.15,y:-4,hp:1});
  Object.assign(g.p,{x:12.95,y:-4,yaw:0});
  g.alert(lord.ix);
  g.kindle(lord);
  assert(g.flareDanger&&g.world.free(g.p.x,g.p.y,.29));
  assert(!g.world.free(lord.x-g.emberFlare.radius,g.p.y,.29));
  frame(70);
  assert.match(elements.hint.innerHTML,/Flare · Leave ring or reach water/);
});
