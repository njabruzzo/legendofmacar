'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [side,pose] of [
  ['rear',{x:.25,y:28.5,yaw:Math.atan2(2.83,-.16),pitch:-.34}],
  ['lateral',{x:-.25,y:28.5,yaw:Math.atan2(3.33,-.16),pitch:-.30}]
])for(const coarse of [false,true])test('Xorn West · a distant cask does not roll Disarm on the '+side+' plate, touch='+coarse,async()=>{
  const {game:g,frame,listeners,elements:{hint,prompt}}=await boot({coarse});
  for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
  const ix=g.s.ix=4;
  g.passUnseen(ix);
  g.refresh();
  Object.assign(g.p,pose);
  const press=key=>{
    listeners.keydown({key,preventDefault(){}});
    listeners.keyup({key});
    frame(100);
  };
  frame(100);
  assert(g.world.free(g.p.x,g.p.y,.29));
  assert.equal(g.approach(),null);
  assert.equal(g.distantSupply(),'supplies');
  const hp=g.s.party[0].hp;
  g.roll=()=>1;
  press('e');
  assert.equal(g.s.party[0].hp,hp);
  assert(!g.floor.traps[ix]);
  assert(!g.floor.searched.includes(ix));
  assert.match(hint.innerHTML,/Move closer to search supplies/);
  assert.doesNotMatch(prompt.innerHTML,/Disarm/);
  press('f');
  assert(g.floor.searched.includes(ix));
  press('e');
  assert(!g.floor.traps[ix]);
  assert.match(hint.innerHTML,/Supplies already searched/);
  g.p.pitch=0;
  frame(100);
  assert.equal(g.nearby()?.act,'trap');
  const plate=g.area.trap;
  g.p.yaw=Math.atan2(plate.x-g.p.x,g.p.y-plate.y);
  frame(100);
  assert.match(prompt.innerHTML,/Disarm/);
  g.roll=()=>20;
  press('e');
  assert(g.floor.traps[ix]);
  assert.equal(g.s.party[0].hp,hp);
});
