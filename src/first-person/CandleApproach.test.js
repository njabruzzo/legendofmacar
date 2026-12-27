'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Approach the entrance candle before reading it, touch='+coarse,async()=>{
  const {game:g,frame,elements:{hint,prompt},listeners}=await boot({coarse});
  const stand=g.area.props.find(o=>o.name==='Candelabrum_tall');
  const cue=/Move closer to read the flames/;
  const aim=distance=>{
    Object.assign(g.p,{x:stand.x+distance,y:stand.y,yaw:-Math.PI/2});
    assert(g.world.free(g.p.x,g.p.y,.29));
    frame(100);
  };
  frame();
  aim(3.2);
  assert.match(hint.innerHTML,cue);
  assert.equal(g.nearby(),null);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  g.face(Math.PI/2);
  frame(100);
  assert.doesNotMatch(hint.innerHTML,cue);
  aim(4.1);
  assert.doesNotMatch(hint.innerHTML,cue);
  aim(2.3);
  assert.doesNotMatch(hint.innerHTML,cue);
  assert.match(prompt.innerHTML,/data-cmd="use".*Read the flames/);
  if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
  else listeners.keydown({key:'e',preventDefault(){}});
  assert.equal(g.fx.candle?.ix,6);
  assert.equal(g.allies,0);
});

for(const coarse of [false,true])for(const behindMacar of [false,true])for(const pinned of [false,true])
test('Pordum’s directions reveal the candle, touch='+coarse+', rear='+behindMacar+', pin='+pinned,async()=>{
  const {game:g,frame,elements:{hint,prompt,modal},listeners:l}=await boot({coarse});
  const act=cmd=>coarse?l.click({target:{closest:()=>({dataset:{cmd}})},detail:1}):
    l.keydown({key:'e',preventDefault(){}});
  if(behindMacar)l.keydown({key:'o',preventDefault(){}});
  assert.equal(g.behindMacar,behindMacar);
  if(pinned)g.command('pin',6);
  frame();act('use');
  for(let i=0;i<34&&!modal.open;i++)frame();
  assert(modal.open);
  act('close');
  const stand=g.area.props.find(o=>o.name==='Candelabrum_tall');
  const cue=/Move closer to read the flames/;
  Object.assign(g.p,{x:stand.x+3.2,y:stand.y,yaw:-Math.PI/2});
  frame(100);
  assert.match(hint.innerHTML,/Split stone unlocked/);
  assert.match(hint.innerHTML,pinned?/Compass follows your map pin/:/Follow the compass diamond next/);
  assert.match(hint.innerHTML,cue);
  assert.match(hint.innerHTML,coarse?/Gather company/:/Gather kin/);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  g.face(Math.PI/2);frame(100);
  assert.doesNotMatch(hint.innerHTML,cue);
  assert.match(hint.innerHTML,pinned?/Compass follows your map pin/:/Follow the compass diamond to Fendur/);
  Object.assign(g.p,{x:stand.x+2.3,yaw:-Math.PI/2});
  frame(100);
  assert.doesNotMatch(hint.innerHTML,cue);
  assert.doesNotMatch(hint.innerHTML,/directions/);
  assert.match(prompt.innerHTML,/data-cmd="use".*Read the flames/);
  act('use');
  assert.equal(g.fx.candle?.ix,6);
  assert.equal(g.floor.pin,pinned?6:undefined);
  assert.equal(g.allies,1);
});
