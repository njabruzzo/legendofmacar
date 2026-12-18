'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
const cp='legendofmacar.underworld.book1.v2.checkpoint';

for(const command of ['save','restore','retry']){
  test('Ignore '+command+' after leaving the checkpoint controls',async()=>{
    const data=new Map();
    const h=await boot({localStorage:{
      getItem:key=>data.get(key)??null,
      setItem:(key,value)=>data.set(key,value)
    }});
    const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
    const snapshot=JSON.stringify({...h.game.s,days:5});
    data.set(cp,snapshot);
    h.game.s.days=9;
    click('menu');
    if(command==='restore')click('load');
    click('close');
    click(command);
    assert.equal(h.game.s.days,9);
    assert.equal(JSON.parse(data.get(cp)).days,5);
  });
}