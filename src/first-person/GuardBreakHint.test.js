'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function encounter(coarse,stamina){
  const {game:g,elements,frame,listeners}=await boot({coarse});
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
  return {g,elements,frame,listeners};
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

for(const coarse of [false,true])for(const held of [false,true]){
  test('First recovered guard frame, touch='+coarse+', held='+held,async()=>{
    const {g,elements,frame,listeners}=await encounter(coarse,12);
    if(held){
      if(coarse)listeners.pointerdown({pointerType:'touch',pointerId:1,button:0,isPrimary:true,
        target:{closest:()=>({dataset:{cmd:'guard'}})}});
      else listeners.keydown({key:'2',code:'Digit2',preventDefault(){}});
    }
    frame(70);
    for(let i=0;i<5;i++)frame(110);
    assert(g.timers.stun>0&&g.timers.stun<.016);
    assert.match(elements.hint.innerHTML,/Guard broken/);
    frame(16);
    assert.equal(g.timers.stun,0);
    assert.doesNotMatch(elements.hint.innerHTML,/Guard broken/);
    assert.equal(!!g.guarding,held);
    if(held)assert.match(elements.hint.innerHTML,/Guarding/);
  });
}

for(const coarse of [false,true])test('Guard break distinguishes a committed dodge from a free step, touch='+coarse,async()=>{
  const {g,elements,frame,listeners}=await encounter(coarse,23);
  g.timers.poison=.37;
  frame(70);
  assert.match(elements.hint.innerHTML,/Guard broken · Dodge · Poisoned/);
  if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'dodge'}})},detail:1});
  else listeners.keydown({key:' ',preventDefault(){}});
  assert.equal(g.p.stamina,1);
  frame(130);frame(130);
  assert(g.timers.evade>0&&!g.canDodge);
  assert.match(elements.hint.innerHTML,/Guard broken · Dodging · Poisoned/);
  frame(16);
  assert(g.timers.evade===0&&g.timers.stun>0&&!g.canDodge);
  assert.match(elements.hint.innerHTML,/Guard broken · Step clear · Poisoned/);
  frame(100);
  assert.equal(g.timers.poison,0);
  assert.equal(elements.hint.innerHTML,'Guard broken · Step clear');
});
