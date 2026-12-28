'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [ix,act,x,y] of [
  [7,'vault',16,-5.185],
  [11,'dig',Math.SQRT2,19.77-Math.SQRT2]
])test('Floor IV · looking at distant tools defers '+act+' until Macar turns back',async()=>{
  const {game:g,frame,elements:{prompt,hint}}=await boot();
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=ix;
  g.alert(ix);
  for(const foe of g.floor.foes[ix])foe.hp=0;
  g.cleanup();
  if(act==='vault')g.floor.open[ix]=true;
  g.refresh();
  const target=g.items.find(o=>o.ix===ix&&o.act===act);
  const pick=g.area.tools,d=Math.hypot(pick.x-x,pick.y-y);
  const bearing=o=>Math.atan2(o.x-x,y-o.y);
  // Aim at the exposed timber to the left of the rubble.
  const yaw=bearing(pick)-Math.asin(.25/d);
  Object.assign(g.p,{x,y,yaw,pitch:0});
  frame(100);
  assert(g.world.free(x,y,.33));
  assert.equal(g.nearby()?.act,act);
  const pitch=Math.atan2(g.area.z+.51-g.eyeZ,Math.sqrt(d*d-.25*.25));
  g.p.pitch=pitch;
  frame(100);
  assert(d>4&&g.aimedDistantProp(pick,6)&&g.aimedAtPickEdge(pick));
  g.command('use');
  assert(!g.floor.vaults[ix]&&!g.floor.dig&&!g.floor.searched.includes(ix));
  assert.equal(g.nearby(),null);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  assert.match(hint.innerHTML,/Move closer to search tools/);

  g.p.yaw=bearing(target);
  frame(100);
  assert.equal(g.nearby()?.act,act);
  assert(prompt.innerHTML.includes(target.label));
  g.command('use');
  assert(act==='vault'?g.floor.vaults[ix]:g.floor.dig===1);
});
