'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [ix,act,x,y,pitch] of [
  [4,'eggs',.184,30.836,-.229],
  [1,'tooth',33.167,30.003,-.372]
])for(const coarse of [false,true])test('Floor IV · distant barrel aim preserves the nearby '+act+', touch='+coarse,async()=>{
  const {game:g,frame,listeners,elements:{hint,prompt}}=await boot({coarse});
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=ix;
  g.passUnseen(ix);
  const item=g.items.find(i=>i.ix===ix&&i.act===act);
  const cask=g.area.props.filter(o=>o.name==='Barrel').at(-1);
  const face=o=>{g.p.yaw=Math.atan2(o.x-x,y-o.y);frame(100);};
  const pressE=()=>{
    listeners.keydown({key:'e',preventDefault(){}});
    listeners.keyup({key:'e'});
    frame(100);
  };
  Object.assign(g.p,{x,y,pitch});
  assert(g.world.free(x,y,.33));
  face(cask);
  assert(!g.canReachProp(cask));
  assert(g.aimedAtCask(cask,0));
  assert.equal(g.distantSupply(),'supplies');
  assert.match(hint.innerHTML,/Move closer to search supplies/);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  const {xp,bag:{gp}}=g.s;
  pressE();
  assert.equal(g.s.bag.gp,gp);
  assert.equal(g.s.xp,xp);
  assert(!g.floor.searched.includes(ix));
  assert(!g.floor.looted.includes(ix));
  assert(!g.s.found.includes('grond_tooth_electrum_4'));
  assert(g.items.some(i=>i.ix===ix&&i.act===act));

  // Change only the bearing. The same downward pitch must allow the intended pickup.
  face(item);
  assert.equal(g.nearby()?.act,act);
  assert.match(prompt.innerHTML,/data-cmd="use"/);
  if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
  else pressE();
  assert.equal(g.s.bag.gp,gp+(act==='eggs'?90:-1));
  assert.equal(g.s.found.includes('grond_tooth_electrum_4'),act==='tooth');
  assert(!g.items.some(i=>i.ix===ix&&i.act===act));
});
