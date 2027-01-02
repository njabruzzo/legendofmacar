'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
const primary='legendofmacar.underworld.book1.v2';
const cp=primary+'.checkpoint';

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

for(const coarse of [false,true])for(const panel of ['menu','dead','won']){
  test('Recover a checkpoint missing its chronicle from '+panel+', touch='+coarse,async()=>{
    const {game}=await boot();
    const active=JSON.parse(JSON.stringify(game.s));
    if(panel==='dead'){active.dead=true;active.party[0].hp=0;}
    if(panel==='won')active.won=true;
    const slot={...game.s,days:9,xp:5134,log:coarse?null:undefined};
    const raw=JSON.stringify(slot);
    const data=new Map([[cp,raw],[primary,JSON.stringify(active)]]);
    const h=await boot({coarse,localStorage:{
      getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
    }});
    const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    if(panel==='menu')click('menu');
    const action=panel==='dead'?'restore':'load';
    assert.match(h.elements.modal.innerHTML,new RegExp('data-cmd="'+action+'"'));
    click(action);
    assert.match(h.elements.modal.innerHTML,/chronicle/i);
    assert.equal(data.get(cp),raw);
    assert.notEqual(h.game.s.days,9);
    click('restore');
    h.frame(16);
    assert.equal(h.game.s.days,9);
    assert.equal(h.game.s.xp,5134);
    assert(Array.isArray(h.game.s.log));
    assert.equal(data.get(cp),raw);
  });
}

for(const action of ['cancel','replaced','invalid']){
  test('Checkpoint chronicle recovery protects progress on '+action,async()=>{
    const data=new Map();
    const h=await boot({localStorage:{
      getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
    }});
    const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    const active=h.game;
    const state={...active.s,log:null,days:17};
    if(action==='invalid')state.party=[];
    data.set(cp,JSON.stringify(state));
    click('menu');
    click('load');
    if(action==='replaced')data.set(cp,JSON.stringify({...state,days:21}));
    const expected=data.get(cp);
    click(action==='cancel'?'close':'restore');
    h.frame(16);
    assert.equal(h.game,active);
    assert.equal(data.get(cp),expected);
  });
}

test('The only checkpoint is offered at startup when just the chronicle is missing',async()=>{
  const {game}=await boot();
  const raw=JSON.stringify({...game.s,log:null,days:14});
  const data=new Map([[cp,raw]]);
  const h=await boot({localStorage:{
    getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
  }});
  assert.equal(h.elements.modal.className,'load');
  assert.match(h.elements.modal.innerHTML,/empty chronicle/);
  assert.equal(data.get(cp),raw);
  h.listeners.click({target:{closest:()=>({dataset:{cmd:'restore'}})},detail:1});
  h.frame(16);
  assert.equal(h.game.s.days,14);
  assert.equal(data.get(cp),raw);
});
