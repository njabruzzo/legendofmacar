'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [floor,ix,x] of [[1,13,67.73913],[6,9,52.51913]]){
  for(const coarse of [false,true])test('Floor '+floor+' · aim at tools beside a seal, touch='+coarse,async()=>{
    const {game:g,frame,listeners,elements:{hint,prompt}}=await boot({coarse});
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    if(g.hostile(g.room))g.passUnseen(ix);
    g.refresh();
    const press=key=>{
      listeners.keydown({key,preventDefault(){}});
      listeners.keyup({key});
      frame(100);
    };
    Object.assign(g.p,{x,y:16.60617,yaw:-.02330193,pitch:-.325485});
    frame(100);
    assert(g.world.free(x,g.p.y,.29));
    assert.equal(g.approach(),null);
    assert.equal(g.distantSupply(),'tools');
    const xp=g.s.xp;
    press('e');
    assert.equal(g.s.xp,xp);
    assert(!g.floor.open[ix]);
    assert.match(hint.innerHTML,/Move closer to search tools/);
    assert.doesNotMatch(prompt.innerHTML,/glowing seal/);
    for(const pitch of [0,-.06,-.75]){
      g.p.pitch=pitch;
      assert.equal(g.nearby()?.act,'panel');
    }
    g.p.pitch=-.325485;
    g.p.yaw-=.21;
    assert.equal(g.nearby()?.act,'panel');
    g.p.yaw+=.21;
    g.roll=()=>20;
    press('f');
    assert(g.floor.searched.includes(ix));
    assert(!g.floor.open[ix]);
    const seal=g.nearby();
    assert.equal(seal?.act,'panel');
    g.p.yaw=Math.atan2(seal.x-g.p.x,g.p.y-seal.y);
    frame(100);
    press('e');
    assert(g.floor.open[ix]);
    assert.equal(g.s.xp,xp+120);
  });
}
