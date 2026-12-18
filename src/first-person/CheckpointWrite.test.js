'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
const cp='legendofmacar.underworld.book1.v2.checkpoint';

for(const change of ['created','replaced','removed','unreadable']){
  test('Reject stale Save when the checkpoint is '+change,async()=>{
    const data=new Map();
    let blocked=false;
    const h=await boot({localStorage:{
      getItem:key=>{
        if(key===cp&&blocked)throw Error('Unavailable');
        return data.get(key)??null;
      },
      setItem:(key,value)=>data.set(key,value)
    }});
    const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
    const save=xp=>data.set(cp,JSON.stringify({...h.game.s,xp}));
    if(change!=='created')save(5000);
    click('menu');
    if(change==='created'||change==='replaced')save(7000);
    if(change==='removed')data.delete(cp);
    if(change==='unreadable')blocked=true;
    const before=data.get(cp);
    click('save');
    assert.equal(data.get(cp),before);
    assert.match(h.elements.notice.innerHTML,/not saved/i);
    blocked=false;
    click('menu');click('save');
    assert.equal(JSON.parse(data.get(cp)).xp,h.game.s.xp);
    assert.match(h.elements.notice.innerHTML,/Checkpoint saved/);
  });
}
