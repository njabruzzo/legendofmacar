'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('A replayed compass click cannot clear a marker or dismiss another dialog, touch='+coarse,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:0});
    click('map');
    click('pin','1');
    assert.equal(g.floor.pin,1);
    click('pin','1');
    assert.equal(g.floor.pin,1);
    click('camp');
    click('pin','0');
    assert.equal(g.floor.pin,1);
    assert(elements.modal.open);
    click('close');
    click('journal');
    click('pin','1');
    assert.equal(g.floor.pin,1);
    assert(elements.modal.open);
    click('pin','0');
    assert.equal(g.floor.pin,undefined);
  });

  test('Map ignores unseen and invalid destinations, touch='+coarse,async()=>{
    const {game:g,listeners,elements}=await boot({coarse});
    const click=(cmd,arg='')=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:0});
    click('map');
    for(const arg of ['2','-1','bad']){
      click('pin',arg);
      assert.equal(g.floor.pin,undefined);
      assert(elements.modal.open);
    }
  });
}