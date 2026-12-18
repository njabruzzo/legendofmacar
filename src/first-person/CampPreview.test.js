'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const food of [0,1]){
  test('Camp previews actual dawn health without spending rations, touch='+coarse+', food='+food,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    const hero=g.s.party[0];
    for(const hp of [1,hero.max-1]){
      hero.hp=hp;
      g.s.bag.rations=food;
      const day=g.s.days;
      const dawn=food?hero.max:Math.min(hero.max,hp+Math.ceil(hero.max*.4));
      click('camp');
      assert.match(elements.modal.innerHTML,new RegExp('Macar · '+hp+' → '+dawn+' HP'));
      click('close');
      assert.equal(g.s.days,day);
      assert.equal(hero.hp,hp);
      assert.equal(g.s.bag.rations,food);
      click('camp');click('rest');
      assert.equal(hero.hp,dawn);
      assert.equal(g.s.days,day+1);
      assert.equal(g.s.bag.rations,0);
    }
  });
}