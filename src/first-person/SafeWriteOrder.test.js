'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2',safe=id+'.safe';

for(const action of ['reset','timer','battle']){
  test('Primary quota failure preserves the last safe slot during '+action,async()=>{
    const data=new Map();
    let blocked=false,failures=0,backupWrites=0;
    const localStorage={getItem:k=>data.get(k)??null,setItem(k,v){
      if(blocked&&k===id){failures++;throw Error('quota');}
      if(blocked&&k===safe)backupWrites++;
      data.set(k,v);
    }};
    const h=await boot({localStorage});
    h.game.s.days=9;
    h.frame(3000);
    const prior=data.get(safe);
    assert.equal(JSON.parse(prior).days,9);
    h.game.s.days=10;
    blocked=true;
    const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    if(action==='reset'){click('reset');click('fresh');}
    if(action==='timer')h.frame(3000);
    if(action==='battle'){
      h.game.command=()=>{h.game.s.combat={round:1};h.game.fx={battle:true};};
      h.listeners.keydown({key:'1',code:'Digit1',preventDefault(){}});
    }
    assert(failures>0);
    assert.equal(backupWrites,0);
    assert.equal(data.get(safe),prior);
    blocked=false;
    h.game.s.combat=null;
    h.frame(3000);
    assert.equal(JSON.parse(data.get(safe)).days,h.game.s.days);
  });
}
