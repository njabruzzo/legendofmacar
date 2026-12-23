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
