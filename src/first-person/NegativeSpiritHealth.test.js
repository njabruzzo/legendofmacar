'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const treatment of ['cold camp','prayer'])test('Recover negative saved spirit HP before '+treatment,async()=>{
  const {game}=await boot();
  Object.assign(game.s.party[2],{up:true,hp:-1000});
  game.s.party[4].up=true;
  game.s.bag.rations=0;
  const raw=JSON.stringify(game.s);
  const {game:g,listeners,elements}=await boot({localStorage:{getItem:k=>k===id?raw:null,setItem(){}}});
  const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  const brother=g.s.party[2];
  click('hero','2');
  assert.match(elements.modal.innerHTML,/data-cmd="camp"/);
  assert.equal(brother.hp,0);
  if(treatment==='cold camp'){
    click('camp');click('rest');
    assert.equal(brother.hp,Math.ceil(brother.max*.4));
  }else{
    click('power','4');
    assert.ok(brother.hp>0);
    assert.match(g.s.log[0],/1 revived/);
  }
});