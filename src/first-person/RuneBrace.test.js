'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {pose,timing}=require('./Maul');

for(const quiet of [false,true])test('Both grips follow the rune brace and settle, reduced='+quiet,()=>{
  const idle=pose({quiet});
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  let last=idle,peak=0;
  for(let ms=0;ms<=740;ms++){
    const rig=pose({casting:true,remaining:timing.cast-ms/1000,quiet});
    assert.ok(distance(rig.head,last.head)<.6);
    assert.ok(Math.abs(distance(...rig.grips)-115)<1e-8);
    assert.ok(rig.head.x>800);
    for(const grip of rig.grips)assert.ok(grip.y<676);
    peak=Math.max(peak,distance(rig.head,idle.head));
    last=rig;
  }
  assert.deepEqual(last,idle);
  assert.ok(quiet?peak>0&&peak<6:peak>40&&peak<60);
});

// A carry-anchor change must not amplify the quiet rune recoil. Compare
// authored transform deltas at maximum brace for both carry and altar.
test('Quiet brace preserves the attenuated authored displacement',()=>{
  const weight=.16*.16*(3-2*.16);
  for(const rite of [0,.25,.5,.75,1]){
    const options={rite,casting:true,remaining:timing.cast-.16};
    const normal=pose(options),quiet=pose({...options,quiet:true});
    const idle=pose({rite}),quietIdle=pose({rite,quiet:true});
    for(const key of ['x','y','angle']){
      assert.ok(Math.abs((quiet[key]-quietIdle[key])-(normal[key]-idle[key])*weight)<1e-9);
    }
  }
});
