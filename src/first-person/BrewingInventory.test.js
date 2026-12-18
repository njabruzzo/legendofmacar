'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const coarse of [false,true]){
  test('Field crafting shows saved potion and ale totals between batches, touch='+coarse,async()=>{
    const data=new Map();
    const options={coarse,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}};
    const h=await boot(options);
    const click=(cmd,arg)=>h.listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:coarse?1:0});
    const b=h.game.s.bag,potions=b.potion,ale=b.ale;
    Object.assign(b,{barley:3,resin:2,bone:2});
    const check=(p,a)=>{
      assert.ok(h.elements.modal.innerHTML.includes('Potions '+p+' · Ale '+a));
      const saved=JSON.parse(data.get(id)).bag;
      assert.equal(saved.potion,p);
      assert.equal(saved.ale,a);
    };
    click('forge');
    click('craft','healing_potion');check(potions+1,ale);
    click('craft','marrow_draught');check(potions+3,ale);
    click('craft','cave_ale');check(potions+3,ale+2);
    click('craft','cave_ale');check(potions+3,ale+2);
    const restored=await boot(options);
    restored.listeners.keydown({key:'k',preventDefault(){}});
    assert.ok(restored.elements.modal.innerHTML.includes('Potions '+(potions+3)+' · Ale '+(ale+2)));
    for(const material of ['barley','resin','bone'])assert.equal(restored.game.s.bag[material],0);
  });
}
