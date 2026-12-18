'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Goblin Watch seal is actionable only after the guards fall, coarse='+coarse,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse});
    const key=key=>listeners.keydown({key,preventDefault(){}});
    g.s.ix=7;
    Object.assign(g.p,{x:49.576,y:11.528,yaw:-1.396});
    assert(g.world.free(g.p.x,g.p.y));
    key('c');
    for(let i=0;i<30;i++)frame(30);
    assert.equal(g.s.combat,null);
    assert.equal(g.nearby()?.act,'panel');
    assert.doesNotMatch(elements.prompt.innerHTML,/data-cmd="use"/);
    assert.doesNotMatch(elements.reticle.className,/ready/);
    assert.match(elements.hint.innerHTML,/Guarded/);
    key('e');
    assert(!g.floor.open[7]);
    assert.match(g.message,/guarded/);
    g.timers.poison=1;
    frame();
    assert.match(elements.hint.innerHTML,/Poisoned/);
    g.timers.poison=0;
    g.alert(7);
    for(const m of g.floor.foes[7])m.hp=0;
    g.cleanup();
    frame(80);frame(80);
    assert.match(elements.prompt.innerHTML,/Press the glowing seal/);
    assert.match(elements.reticle.className,/ready/);
    assert.doesNotMatch(elements.hint.innerHTML,/Guarded/);
    if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
    else key('e');
    assert.equal(g.floor.open[7],true);
  });
}

test('Guarded halls preserve stealth searches and combat interactions',async()=>{
  const {game:g}=await boot();
  g.s.ix=7;
  assert(g.hostile(g.room));
  for(const combat of [null,{round:1}]){
    g.s.combat=combat;
    for(const act of ['trap','brazier'])assert.equal(g.interactionGuarded(act),false);
    for(const act of ['barrel','tools'])assert.equal(g.interactionGuarded(act),!!combat);
    for(const act of ['panel','dig','hammer','anvil','ritual'])assert.equal(g.interactionGuarded(act),true);
  }
});
