'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const action of ['timer','restore']){
  test('Paused recovery protects the last readable backup on '+action,async()=>{
    const {game}=await boot();
    const safe=JSON.stringify({...game.s,days:42});
    const checkpoint=JSON.stringify({...game.s,days:7});
    const data=new Map([[id,'broken'],[id+'.recovery','older'],[id+'.safe',safe],[id+'.checkpoint',checkpoint]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const h=await boot({localStorage});
    assert.equal(h.game.s.days,42);
    const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    if(action==='restore'){
      click('menu');click('load');click('restore');
      assert.equal(h.game.s.days,7);
    }else{
      h.game.s.days++;
      h.frame(3000);
    }
    assert.equal(data.get(id),'broken');
    assert.equal(data.get(id+'.recovery'),'older');
    assert.equal(JSON.parse(data.get(id+'.safe')).days,42);
    assert.equal(data.get(id+'.safe'),safe);
    click('menu');click('save');
    assert.equal(JSON.parse(data.get(id+'.checkpoint')).days,h.game.s.days);
    assert.equal((await boot({localStorage})).game.s.days,42);
  });
}
