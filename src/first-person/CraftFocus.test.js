'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('Keyboard brewing retains the same recipe until the last ingredients are spent',async()=>{
  const {game:g,listeners,elements:{modal},document}=await boot();
  g.s.bag.resin=g.s.bag.barley=2;
  listeners.keydown({key:'k',preventDefault(){}});
  const control=(cmd,arg)=>({dataset:{cmd,arg},style:{},getBoundingClientRect(){return {height:arg==='cave_ale'?54:66.5};},
    focus(){document.activeElement=this;},closest(){return this;}});
  const close=control('close',''),other=control('craft','cave_ale');
  let recipe=control('craft','healing_potion');
  modal.querySelector=selector=>selector==='button:not(:disabled)'?close:null;
  modal.querySelectorAll=()=>[other,recipe];
  recipe.focus();
  const brew=()=>{
    const previous=recipe;
    recipe=control('craft','healing_potion');
    recipe.disabled=g.s.bag.resin===1;
    listeners.click({target:previous,detail:0});
  };
  const count=g.s.bag.potion;
  brew();
  assert.equal(g.s.bag.potion,count+1);
  assert.equal(document.activeElement,recipe);
  assert.equal(other.style.minHeight,'54px');
  assert.equal(recipe.style.minHeight,'66.5px');
  brew();
  assert.equal(g.s.bag.potion,count+2);
  assert.equal(document.activeElement,close);
  assert.equal(modal.open,true);
});
