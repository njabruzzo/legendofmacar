'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [floor,ix,pose,side='rear'] of [
  [2,0,{x:21.51279,y:63.17822,yaw:-.706693,pitch:-.248816}],
  [7,10,{x:51.96,y:32.32,yaw:-.27324494,pitch:-.29615002},'lateral'],
  [7,10,{x:52.532790,y:31.178222,yaw:-.628645,pitch:-.382874}]
])for(const coarse of [false,true])test('Floor '+floor+' · aiming at a distant cask leaves the '+side+' seal shut, touch='+coarse,async()=>{
  const {game:g,frame,listeners,elements:{hint,prompt}}=await boot({coarse});
  for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=ix;
  Object.assign(g.p,pose);
  const press=key=>{
    listeners.keydown({key,preventDefault(){}});
    listeners.keyup({key});
    frame(100);
  };
  frame(100);
  assert(g.world.free(g.p.x,g.p.y,.33));
  assert.equal(g.approach(),null);
  assert.equal(g.distantSupply(),'supplies');
  assert.equal(g.nearby(),null);
  assert.match(hint.innerHTML,/Move closer to search supplies/);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  press('e');
  assert(!g.floor.open[ix]);
  assert(!g.floor.searched.includes(ix));
  press('f');
  assert(g.floor.searched.includes(ix));
  press('e');
  assert(!g.floor.open[ix]);
  assert.match(hint.innerHTML,/Supplies already searched/);
  g.p.pitch=0;
  frame(100);
  const seal=g.nearby();
  assert.equal(seal?.act,'panel');
  g.p.yaw=Math.atan2(seal.x-g.p.x,g.p.y-seal.y);
  frame(100);
  assert(prompt.innerHTML.includes(seal.label));
  press('e');
  assert(g.floor.open[ix]);
});
