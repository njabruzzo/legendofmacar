'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const side of [-1,1]){
  test('A flanker inside the maul sweep gets a directional cue, touch='+coarse+', side='+side,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    g.tick=()=>{};
    g.mobs=[];
    g.spawn(0,['orc'],false);
    const [orc]=g.mobs;
    Object.assign(orc,{x:g.p.x,y:g.p.y-2,mode:'chase'});
    g.s.combat={round:1};
    g.p.yaw=-side*.65;
    const hint=()=>{frame(80);return elements.hint.innerHTML;};
    assert.equal(g.encounterTarget(),null);
    assert.equal(g.maulTarget,orc);
    assert.ok(hint().includes((side<0?'↖':'↗')+(coarse?' Tap Strike':' 1  Strike')));
    g.p.stamina=0;
    assert.doesNotMatch(hint(),/Strike/);
    g.p.stamina=80;
    orc.wind=.4;
    orc.aim=Math.PI;
    orc.duration=.58;
    assert.ok(g.incoming());
    assert.doesNotMatch(hint(),/↖|↗/);
    orc.wind=0;
    g.command('attack');
    assert.equal(g.pendingStrike.target,orc);
    assert.doesNotMatch(hint(),/↖|↗/);
  });
}
