'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const hz of [60,100,120,200,240]){
  test('Drink is ready at 1.45 seconds on a '+hz+' Hz display',async()=>{
    const {game:g,frame}=await boot();
    g.rng=()=>.5;
    frame();
    g.s.party[0].hp=1;
    g.s.bag.potion=5;
    g.command('potion');
    g.s.party[0].hp=1;
    for(let i=1;i<Math.round(hz*1.45);i++)frame(1000/hz);
    g.command('potion');
    assert.equal(g.s.bag.potion,4);
    assert(g.s.brewSeconds>0);
    frame(1000/hz);
    assert.equal(g.s.brewSeconds,undefined);
    g.command('potion');
    assert.equal(g.s.bag.potion,3);
  });
}

test('Dodge is available at the end of a 270 ms dash and leaves no saved delay',async()=>{
  for(const hz of [100,200,300]){
    const {game:g,frame}=await boot();
    g.rng=()=>.5;
    frame();
    g.dodge(1,0);
    for(let i=1;i<Math.round(hz*.27);i++)frame(1000/hz);
    assert(!g.canDodge);
    frame(1000/hz);
    assert(g.canDodge,hz+' Hz');
    assert.equal(g.p.dodgeState,undefined);
  }
});
