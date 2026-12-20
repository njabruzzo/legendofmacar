'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Search supplies, brew from the pack and return, touch='+coarse,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    const sheet=()=>elements.modal.innerHTML;
    g.roll=()=>20;
    const b=g.s.bag;
    b.barley=b.resin=0;
    click('search');
    assert.match(g.s.log[0],/barley.*resin/i);
    assert.equal(b.barley,1);
    assert.equal(b.resin,1);
    const count=b.potion;
    click('pack');
    assert.match(sheet(),/data-cmd="forge"/);
    click('forge','');
    assert.doesNotMatch(sheet(),/forgeSearch|role="status"|native code/);
    assert.match(sheet(),/barley 1\/1/);
    click('craft','healing_potion');
    assert.match(sheet(),/<span role="status">Crafted Healing Potion[.]<\/span>/);
    assert.equal(b.potion,count+1);
    assert.equal(b.barley+b.resin,0);
    assert.match(sheet(),/data-cmd="pack"/);
    click('pack');
    assert.ok(sheet().includes((count+1)+' potions'));
    click('forge','');
    assert.doesNotMatch(sheet(),/Crafted Healing Potion/);
    click('close');
    g.s.combat={round:1};
    click('pack');
    assert.doesNotMatch(sheet(),/data-cmd="forge"/);
  });
}
