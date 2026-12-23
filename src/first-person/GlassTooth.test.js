'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const searched of [false,true])for(const coarse of [false,true])test('King Hall · read the glass without taking the tooth behind Macar, touch='+coarse+', searched='+searched,async()=>{
  const {game:g,frame,elements,listeners}=await boot({coarse});
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd,arg:''}})},detail:1});
  const use=()=>coarse?click('use'):listeners.keydown({key:'e',preventDefault(){}});
  g.floor.lever=true;
  g.travel(2);
  g.s.ix=g.goblinKing.ix;
  for(const m of g.mobs)if(m.ix===g.s.ix)m.hp=0;
  g.cleanup();
  const glass=g.area.hourglasses[1],tooth=g.items.find(o=>o.ix===g.s.ix&&o.act==='tooth');
  const face=o=>g.p.yaw=Math.atan2(o.x-g.p.x,g.p.y-o.y);
  const {prompt,modal}=elements;
  if(searched)g.floor.searched.push(g.s.ix);
  const gold=g.s.bag.gp,xp=g.s.xp;
  Object.assign(g.p,{x:49.51,y:12.96,pitch:0});
  assert(g.world.free(g.p.x,g.p.y,.32));
  face(tooth);
  frame(100);
  assert.match(prompt.innerHTML,/Take the tooth/);
  face(glass);
  use(); // Turning between frames should only refresh the old prompt.
  assert.match(prompt.innerHTML,/Read the hourglass/);
  assert(!modal.open);
  frame(100);
  use();
  assert(modal.open);
  assert.match(modal.innerHTML,/Hourglass Vault/);
  assert.equal(g.s.bag.gp,gold);
  assert.equal(g.s.xp,xp);
  assert(!g.s.found.includes(g.data.quest.id));
  click('close');
  g.p.y=12.97;
  face(glass);
  assert(!g.canReachProp(glass));
  frame(100);
  assert.equal(g.nearby(),null);
  assert.match(elements.hint.innerHTML,/Move closer to read the hourglass/);
  use();
  assert.match(elements.notice.innerHTML,/Move closer and face the object/);
  assert(!modal.open);
  assert.equal(g.s.bag.gp,gold);
  assert.equal(g.s.xp,xp);
  // The opposite jamb is farther than the usual four-metre supply hint.
  Object.assign(g.p,{x:49.34,y:13.43});
  face(g.area.hourglasses[0]);
  frame(100);
  assert.match(elements.hint.innerHTML,/Move closer to read the hourglass/);
  use();
  assert.equal(g.s.bag.gp,gold);
  assert.equal(g.s.xp,xp);
  g.p.x=49.51;
  g.p.y=12.96;
  face(tooth);
  frame(100);
  use();
  assert.equal(g.s.bag.gp,gold-1);
  assert.equal(g.s.xp,xp+500);
  assert(g.s.found.includes(g.data.quest.id));
});

test('King Hall · distant glass keeps more closely aimed altar and barrel hints',async()=>{
  const {game:g,frame,elements}=await boot();
  g.floor.lever=true;
  g.travel(2);
  g.s.ix=g.goblinKing.ix;
  for(const m of g.mobs)if(m.ix===g.s.ix)m.hp=0;
  g.cleanup();
  for(const [x,y,yaw,hint] of [
    [49.81,16.56,-.1237953,/Move closer to take the tooth/],
    [50.81,15.66,-.01735184,/Move closer to search supplies/],
    [51.36,16.11,-.24925214,/Move closer to read the hourglass/]
  ]){
    Object.assign(g.p,{x,y,yaw,pitch:0});
    frame(100);
    assert.match(elements.hint.innerHTML,hint);
  }
});
