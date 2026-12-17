'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const choice of [null,0]){
  test('Calling an exhausted company preserves guide choice '+choice,async()=>{
    const {game:g,listeners}=await boot();
    const brother=g.s.party[1];
    brother.up=true;
    brother.hp=0;
    g.s.scout=choice;
    g.scoutStep(0);
    listeners.keydown({key:'g',preventDefault(){}});
    assert.equal(g.s.scout,choice);
    assert.equal(g.message,'Rest to restore your kin.');
    brother.hp=1;
    g.scoutStep(0);
    assert.equal(g.s.scout,choice===0?0:1);
    assert.equal(g.company.length,choice===0?0:1);
  });
}
