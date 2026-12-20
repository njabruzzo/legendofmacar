'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const type of ['ale','potion']){
  test('Pack healing range matches '+type+' rolls and missing HP, touch='+coarse,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    const hero=g.s.party[0];
    for(const missing of [1,9,hero.max-1]){
      hero.hp=hero.max-missing;
      const hp=hero.hp,stock=g.s.bag[type];
      let draws=0;
      g.rng=()=>{draws++;return 0;};
      click('pack');
      const label=elements.modal.innerHTML.split('data-cmd="'+type+'"')[1].split('</button>')[0];
      click('close');
      assert.equal(draws,0);
      assert.equal(hero.hp,hp);
      assert.equal(g.s.bag[type],stock);
      const results=[0,.999999].map(value=>{
        g.rng=()=>value;
        hero.hp=hp;g.s.bag[type]=stock;
        g.drink(type);
        return hero.hp-hp;
      });
      g.s.bag[type]=stock;
      const [low,high]=results;
      const amount=low===high?String(low):low+'–'+high;
      assert.ok(label.includes('+'+amount+' HP'),label);
      assert.ok(label.endsWith(' · '+stock+' in pack'),label);
    }
  });
}
