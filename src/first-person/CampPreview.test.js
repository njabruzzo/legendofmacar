'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

const costs=[[0,'Cold camp'],[1,'Spend last ration'],[6,'Spend 1 of 6 rations']];
for(const coarse of [false,true])for(const [food,cost] of costs){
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
      assert.ok(elements.modal.innerHTML.includes('>Rest until dawn · '+cost+'</button>'));
      click('close');click('rest');
      assert.equal(g.s.days,day);
      assert.equal(hero.hp,hp);
      assert.equal(g.s.bag.rations,food);
      click('camp');click('rest');click('rest');
      assert.equal(hero.hp,dawn);
      assert.equal(g.s.days,day+1);
      assert.equal(g.s.bag.rations,Math.max(0,food-1));
    }
  });
}