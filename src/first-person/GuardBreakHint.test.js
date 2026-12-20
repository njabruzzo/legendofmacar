'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function encounter(coarse,stamina){
  const {game:g,elements,frame}=await boot({coarse});
  g.mobs=[];
  g.spawn(0,['orc'],false);
  const m=g.mobs[0];
  Object.assign(m,{x:g.p.x,y:g.p.y-1.7,attack:'Slam',mode:'chase',cd:5});
  g.s.combat={round:1};
  g.p.stamina=stamina;
  g.timers.regen=1;
  g.guarding=true;
  g.roll=()=>1;
  g.receive(m);
  assert(g.timers.stun>0);
  return {g,elements,frame};
}

for(const coarse of [false,true])for(const stamina of [12,23]){
  test('Broken guard at '+stamina+' stamina, touch='+coarse,async()=>{
    const {g,elements,frame}=await encounter(coarse,stamina);
    frame(70);
    const hint=elements.hint.innerHTML;
    assert.match(hint,/Guard broken/);
    assert.equal(/Dodge/.test(hint),g.canDodge);
    assert.doesNotMatch(hint,/Strike|Block/);
    for(let i=0;i<10;i++)frame(70);
    assert.equal(g.timers.stun,0);
    assert.doesNotMatch(elements.hint.innerHTML,/Guard broken/);
  });
}

for(const coarse of [false,true])for(const stamina of [12,23]){
  test('Poison remains visible through guard break at '+stamina+' stamina, touch='+coarse,async()=>{
    const {g,elements,frame}=await encounter(coarse,stamina);
    g.timers.poison=.18;
    frame(70);
    const hint=elements.hint.innerHTML;
    assert.match(hint,/Guard broken/);
    assert.match(hint,/Poisoned/);
    assert.equal(hint.includes('Dodge'),g.canDodge);
    frame(120);frame(80);
    assert.match(elements.hint.innerHTML,/Guard broken/);
    assert.doesNotMatch(elements.hint.innerHTML,/Poisoned/);
  });
}
