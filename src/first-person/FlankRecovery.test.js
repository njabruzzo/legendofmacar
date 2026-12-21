'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const side of [-1,1]){
  test('Maul guidance returns on the first ready frame without runes, side='+side+', touch='+coarse,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const [orc]=g.mobs;
    Object.assign(orc,{x:g.p.x,y:g.p.y-2,mode:'chase',cd:2});
    g.p.yaw=-side*.65;
    g.s.combat={round:1};
    g.s.focus=0;
    frame(80);
    g.timers.swing=.09;
    frame(80);
    assert.ok(g.heldStrikeDelay>0);
    assert.doesNotMatch(elements.hint.innerHTML,/↖|↗/);
    frame(16);
    assert.equal(g.heldStrikeDelay,0);
    assert.equal(g.maulTarget,orc);
    assert.ok(elements.hint.innerHTML.includes((side<0?'↖':'↗')+(coarse?' Tap Strike':' 1  Strike')));
  });
}
