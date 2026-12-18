'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Ranged guidance waits for Rune recovery, touch='+coarse,async()=>{
  const {game:g,elements,frame,listeners}=await boot({coarse});
  g.mobs=[];
  g.spawn(0,['orc'],false);
  Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-8,mode:'chase',cd:20,hp:100,max:100});
  g.s.combat={round:1};
  frame(80);
  const attrs=new Map();
  const rune={setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k)};
  elements.actions.querySelector=s=>s==='[data-cmd="power"]'?rune:null;
  const key=key=>listeners.keydown({key,preventDefault(){}});
  key('q');
  assert.equal(g.s.focus,2);
  const seconds=(Math.ceil(g.strikeDelay*10)/10).toFixed(1);
  assert.ok(g.strikeDelay>0);
  assert.equal(elements.hint.innerHTML,'Rune recovery · '+seconds+' s');
  assert.equal(attrs.get('data-wait'),seconds);
  key('q');
  assert.equal(g.s.focus,2);
  for(let i=0;i<10;i++)frame(100);
  assert.match(elements.hint.innerHTML,coarse?/Tap Rune/:/Q  Rune strike/);
  assert.equal(attrs.has('data-wait'),false);
  assert.equal(attrs.get('aria-label'),'Rune');
});
