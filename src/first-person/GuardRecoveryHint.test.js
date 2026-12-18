'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Guard recovery and dodge guidance track stamina, touch='+coarse,async()=>{
    const {game:g,listeners,elements,frame}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['orc'],false);
    Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-2,mode:'chase',cd:5});
    g.s.combat={round:1};
    g.p.stamina=8;
    const touch={pointerType:'touch',pointerId:1,button:0,isPrimary:true,target:{closest:()=>({dataset:{cmd:'guard'}})}};
    if(coarse)listeners.pointerdown(touch);
    else listeners.keydown({key:'2',code:'Digit2',preventDefault(){}});
    frame(70);frame(70);
    assert(g.guarding);
    assert.equal(g.p.stamina,8);
    assert.match(elements.hint.innerHTML,/Release Block/);
    if(coarse)listeners.pointerup({...touch,type:'pointerup'});
    else listeners.keyup({key:'2',code:'Digit2'});
    frame(70);
    assert(g.p.stamina>8);
    assert(!g.canDodge);
    assert.doesNotMatch(elements.hint.innerHTML,/Dodge/);
    g.p.stamina=22;
    frame(70);
    assert(g.canDodge);
    assert.match(elements.hint.innerHTML,/Dodge/);
  });
}

test('Guard guidance follows release and recovery before the next scheduled HUD refresh',async()=>{
  const {game:g,listeners,elements,frame}=await boot();
  g.mobs=[];
  g.spawn(0,['orc'],false);
  Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-2,mode:'chase',cd:5});
  g.s.combat={round:1};
  g.p.stamina=9.7;
  const key={key:'2',code:'Digit2',preventDefault(){}};
  listeners.keydown(key);
  frame(70);frame(70);
  assert.match(elements.hint.innerHTML,/Release Block/);
  listeners.keyup(key);
  frame(10);
  assert(!g.guarding);
  assert.match(elements.hint.innerHTML,/Step back to recover stamina/);
  frame(10);
  assert(g.p.stamina>=10);
  assert.doesNotMatch(elements.hint.innerHTML,/recover stamina/);
  listeners.keydown(key);
  frame(10);
  assert(g.guarding);
  assert.match(elements.hint.innerHTML,/Guarding/);
});
