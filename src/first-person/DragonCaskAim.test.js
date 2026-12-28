'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const [ix,act,x,y,pitch] of [
  [3,'hammer',15.04,-2.1,-.23],
  [3,'anvil',34.14,-.714,-.23],
  [3,'anvil',33.723,-1.176,-.312],
  [8,'chest',31.683,31.025,-.343]
])for(const coarse of [false,true])test('Aiming at distant supplies preserves the '+act+' at x='+x+', touch='+coarse,async()=>{
  const {game:g,frame,listeners,elements:{hint,prompt}}=await boot({coarse});
  for(let n=2;n<=(act==='hammer'?8:9);n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=ix;
  for(const m of g.mobs)if(m.ix===ix)m.hp=0;
  g.cleanup();
  if(act!=='chest')assert.ok(g.floor.cleared.includes(ix));
  const cask=g.area.props.filter(o=>o.name==='Barrel').at(act==='hammer'?0:-1);
  const item=g.items.find(i=>i.ix===ix&&i.act===act);
  const face=o=>{g.p.yaw=Math.atan2(o.x-x,y-o.y);frame(100);};
  function pressE(){
    listeners.keydown({key:'e',preventDefault(){}});
    listeners.keyup({key:'e'});
    frame(100);
  }
  Object.assign(g.p,{x,y,pitch});
  face(cask);
  assert.ok(g.world.free(x,y,.33));
  assert.ok(!g.canReachProp(cask)&&g.aimedAtCask(cask,0));
  assert.equal(g.distantSupply(),'supplies');
  assert.match(hint.innerHTML,/Move closer to search supplies/);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  const before={...g.s.bag};
  pressE();
  assert.deepEqual({...g.s.bag},before);
  assert.ok(!g.s.found.includes(act==='hammer'?'holy_hammer':'holy_anvil'));
  assert.ok(!g.floor.looted.includes(ix));
  assert.ok(!g.floor.searched.includes(ix));

  // Keep position and pitch fixed. Only turn toward the relic or chest.
  face(item);
  assert.equal(g.nearby()?.act,act);
  assert.match(prompt.innerHTML,/data-cmd="use"/);
  if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
  else pressE();
  assert.ok(g.floor.looted.includes(ix));
  assert.ok(!g.floor.searched.includes(ix));
  if(act!=='chest')assert.ok(g.s.found.includes('holy_'+act));
  else assert.ok(g.s.bag.gp>before.gp);
});
