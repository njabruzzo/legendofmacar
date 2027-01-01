'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2',cp=id+'.checkpoint';

for(const choice of ['cancel','confirm','changed']){
  test('Fallen checkpoint protects the current retry until confirmation: '+choice,async()=>{
    const {game}=await boot();
    const before={...game.s,days:5};
    const dead=JSON.parse(JSON.stringify(before));
    dead.party[0].hp=0;
    dead.dead=true;
    const saved=JSON.stringify({...dead,_retry:{kind:'beforeFight',state:before}});
    const checkpoint=JSON.stringify({...dead,days:3});
    const data=new Map([[id,saved],[cp,checkpoint]]);
    const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
    const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
    const modal=h.elements.modal;
    assert.match(modal.innerHTML,/Retry from before the fight/);
    click('restore');
    assert.match(modal.innerHTML,/replace your current retry/i);
    assert.equal(h.game.s.days,5);
    assert.equal(data.get(id),saved);
    if(choice==='confirm'){
      click('restore');
      assert.equal(h.game.s.days,3);
      assert.equal(h.game.s.dead,true);
      return;
    }
    if(choice==='changed'){
      data.delete(cp);
      click('restore');
      assert.match(modal.innerHTML,/Checkpoint not loaded/);
    }
    click('close');
    click('retry');
    assert.equal(h.game.s.days,5);
    assert.equal(h.game.s.dead,false);
  });
}
