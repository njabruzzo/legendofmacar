'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [floor,ix,act,pose] of [
  [1,7,'panel',{x:48.812501,y:11.69,yaw:2.094395,pitch:-.246185}],
  [2,17,'trap',{x:48.90239438,y:76.27820179,yaw:1.93731547,pitch:-.25239509}]
])test('A distant pick does not activate the '+act+' behind Macar',async()=>{
  const {game:g,frame,listeners,elements:{hint,prompt}}=await boot();
  if(floor===2){g.floor.lever=true;g.travel(2);}
  g.s.ix=ix;
  g.alert(ix);
  for(const m of g.floor.foes[ix])m.hp=0;
  g.cleanup();
  const rear=g.items.find(o=>o.ix===ix&&o.act===act);
  Object.assign(g.p,pose);
  frame(100);
  assert(g.world.free(g.p.x,g.p.y,.29));
  assert.equal(g.approach(),null);
  assert.equal(g.distantSupply(),'tools');
  assert.equal(g.nearby(),null);
  assert.match(hint.innerHTML,/Move closer to search tools/);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  const hp=g.s.party[0].hp;
  listeners.keydown({key:'e',preventDefault(){}});
  listeners.keyup({key:'e'});
  assert.equal(g.s.party[0].hp,hp);
  assert(!g.floor.searched.includes(ix));
  g.p.yaw=Math.atan2(rear.x-g.p.x,g.p.y-rear.y);
  frame(100);
  assert.equal(g.nearby()?.act,act);
  assert(prompt.innerHTML.includes(rear.label));
});
