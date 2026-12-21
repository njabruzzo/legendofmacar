'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const stamina of [21,22]){
  test((coarse?'Touch':'Keyboard')+' dragon warning at '+stamina+' stamina',async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=3;
    Object.assign(g.p,{x:32,y:5,yaw:0,stamina});
    g.timers.regen=1;
    g.guidance();
    g.tick(.02);
    frame();
    assert(g.breathDanger);
    const hint=elements.hint.innerHTML;
    assert.match(hint,/Dragon fire · Sidestep/);
    g.dodge(1,0);
    assert.equal(g.timers.evade>0,stamina===22);
    assert.equal(/dodge/i.test(hint),g.timers.evade>0);
  });
}

for(const coarse of [false,true])for(const facing of [-1,1]){
  test('Cross the breath lane when facing sideways, touch='+coarse+', facing='+facing,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.rng=()=>.5;
    for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=3;
    Object.assign(g.p,{x:32,y:5,yaw:0});
    g.guidance();
    g.tick(.02);
    frame(75);
    assert.match(elements.hint.innerHTML,/Sidestep/);
    g.p.yaw=facing*Math.PI/2;
    frame(8);
    assert.match(elements.hint.innerHTML,/Dragon fire · Move forward or back/);
    const hp=g.s.party[0].hp;
    for(let i=0;i<70&&g.dragonBreath;i++)g.tick(.02,i<28?{}:{forward:1});
    assert.ok(g.dragonImpact);
    assert.equal(g.s.party[0].hp,hp);
  });
}
