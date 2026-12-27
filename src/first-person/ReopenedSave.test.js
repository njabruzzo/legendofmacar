'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2',cp=id+'.checkpoint';

for(const cmd of ['fresh','save','restore'])for(const detail of [0,1]){
  test('Detached '+cmd+' cannot use a reopened dialog, click detail '+detail,async()=>{
    const db=new Map();
    const h=await boot({localStorage:{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}});
    const click=(cmd,isConnected=true)=>h.listeners.click({detail,target:{closest:()=>({dataset:{cmd},isConnected})}});
    db.set(cp,JSON.stringify({...h.game.s,days:5}));
    const firstDay=h.game.s.days;
    h.game.s.days=9;
    const open=()=>{
      click('menu');
      if(cmd==='fresh')click('reset');
      if(cmd==='restore')click('load');
    };
    open();click('close');open();
    const before=new Map(db);
    click(cmd,false);
    assert.deepEqual(db,before);
    assert.equal(h.game.s.days,9);
    assert(h.elements.modal.open);
    click(cmd);
    assert(!h.elements.modal.open);
    if(cmd==='save')assert.equal(JSON.parse(db.get(cp)).days,9);
    else assert.equal(JSON.parse(db.get(id)).days,cmd==='restore'?5:firstDay);
  });
}
