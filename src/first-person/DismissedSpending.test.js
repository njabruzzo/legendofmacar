'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Closing the forge protects ingredients, touch='+coarse,async()=>{
    const {game:g,listeners}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    const bag=g.s.bag;
    bag.barley=bag.resin=1;
    const before=bag.potion;
    click('forge');
    click('close');
    click('craft','healing_potion');
    assert.equal(bag.potion,before);
    assert.equal(bag.barley+bag.resin,2);
    click('forge');
    click('craft','healing_potion');
    assert.equal(bag.potion,before+1);
  });
  test('Switching character sheets protects talent points, touch='+coarse,async()=>{
    const {game:g,listeners}=await boot({coarse});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    g.s.lv=4;
    g.s.party[1].up=true;
    click('hero','0');
    click('close');
    click('hero','1');
    click('train','might');
    assert.equal(g.points,1);
    click('close');
    click('hero','0');
    click('train','might');
    assert.equal(g.points,0);
    assert.equal(g.s.talents.might,1);
  });
}
