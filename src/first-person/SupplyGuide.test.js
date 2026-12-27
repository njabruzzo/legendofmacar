'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const behindMacar of [false,true])for(const pinned of [false,true])
test('Pordum’s directions reveal supplies, touch='+coarse+', rear='+behindMacar+', pin='+pinned,async()=>{
  const {game:g,frame,elements:{hint,prompt,modal},listeners:l}=await boot({coarse,audio:{innerWidth:460,innerHeight:250}});
  const act=cmd=>coarse?l.click({target:{closest:()=>({dataset:{cmd}})},detail:1}):
    l.keydown({key:'e',preventDefault(){}});
  if(behindMacar)l.keydown({key:'o',preventDefault(){}});
  assert.equal(g.behindMacar,behindMacar);
  if(pinned)g.command('pin',6);
  frame();act('use');
  for(let i=0;i<34&&!modal.open;i++)frame();
  assert(modal.open);
  act('close');
  const barrel=g.area.props.find(o=>o.name==='Barrel'&&o.h<1);
  const aim=d=>{
    Object.assign(g.p,{x:barrel.x,y:barrel.y+d,yaw:0,pitch:-.25});
    assert(g.world.free(g.p.x,g.p.y,.29));
    frame(100);
  };
  const cue=/Move closer to search supplies/;
  aim(3.2);
  assert.equal(g.distantSupply(),'supplies');
  assert.match(hint.innerHTML,cue);
  assert.match(hint.innerHTML,coarse?/Menu → Search room/:/press F/);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  g.face(Math.PI/2);frame(100);
  assert.doesNotMatch(hint.innerHTML,cue);
  assert.match(hint.innerHTML,/Split stone unlocked/);
  assert.match(hint.innerHTML,pinned?/Compass follows your map pin/:/Follow the compass diamond to Fendur/);
  aim(2.1);
  assert.match(prompt.innerHTML,/data-cmd="use".*Search supplies/);
  assert.doesNotMatch(hint.innerHTML,/directions/);
  g.rng=()=>.5;
  const before=g.s.bag.potion;
  act('use');frame(100);
  assert.equal(g.s.bag.potion,before+1);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  assert.equal(hint.innerHTML,'Supplies already searched');
  assert.equal(hint.className,'spent-supply');
  aim(3.2);
  assert.doesNotMatch(hint.innerHTML,cue);
  assert.match(hint.innerHTML,/Supplies already searched/);
  g.command('search');
  assert.equal(g.s.bag.potion,before+1);
  assert.deepEqual([...g.floor.searched],[0]);
  assert.equal(g.floor.pin,pinned?6:undefined);
  assert.equal(g.allies,1);

  // Talpor shares the aim cone with a spent barrel.
  const talpor=g.items.find(o=>o.act==='talpor');
  Object.assign(g.p,{x:33,y:57.6,pitch:0,yaw:Math.atan2(talpor.x-33,57.6-talpor.y)});
  frame(100);
  assert.match(hint.innerHTML,/Split stone unlocked/);
  assert.match(hint.innerHTML,/Move closer to Talpor/);
  assert.equal(hint.className,'');
});

for(const coarse of [false,true])test('The pick vanishes after the room shortcut, touch='+coarse,async()=>{
  const {game:g,frame,elements:{hint,modal},listeners:l}=await boot({coarse});
  const key=key=>{l.keydown({key,preventDefault(){}});l.keyup({key});};
  const click=(cmd,arg)=>l.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  frame();coarse?click('use'):key('e');
  for(let i=0;i<34&&!modal.open;i++)frame();
  assert(modal.open);
  coarse?click('close'):key('e');
  const ix=g.s.ix=g.rooms.findIndex(r=>r.id==='burial');
  const {x,y}=g.area.tools;
  Object.assign(g.p,{x:x-2.41,y,yaw:Math.PI/2});
  frame(100);
  assert.equal(g.distantSupply(),'tools');
  assert.match(hint.innerHTML,/Split stone unlocked/);
  assert.match(hint.innerHTML,coarse?/search tools\s+or use Menu → Search room/:/search tools or press F/);
  if(coarse){click('menu');click('search','room-1-'+ix);}else key('f');
  frame(100);
  assert.equal(g.floor.searched.filter(i=>i===ix).length,1);
  assert.equal(g.distantSupply(),null);
  assert.match(hint.innerHTML,/Split stone unlocked/);
  assert.doesNotMatch(hint.innerHTML,/search tools|Search room|press F|already searched/i);
});
