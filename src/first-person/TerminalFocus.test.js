'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const slot='legendofmacar.underworld.book1.v2.checkpoint';

async function setup(){
  const saves=new Map();
  const {game,document,elements:{modal},listeners}=await boot({localStorage:{
    getItem:key=>saves.get(key)??null,setItem:(key,value)=>saves.set(key,value)
  }});
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
  const control=name=>({name,focus(){document.activeElement=this;}});
  const title=control('title'),cancel=control('Cancel'),action=control('restart or retry');
  modal.querySelector=selector=>{
    if(selector==='#dialog-title')return title;
    if(selector==='.primary:not(:disabled)'){
      if(modal.className==='won')return null;
      return modal.className==='dead'?action:cancel;
    }
    if(selector==='button:not(:disabled)')return action;
    return null;
  };
  return {game,document,modal,saves,click,title,cancel};
}

for(const end of ['won','dead']){
  test('First '+end+' panel focuses the heading before any action',async()=>{
    const {game,document,modal,saves,click,title}=await setup();
    saves.set(slot,JSON.stringify({...game.s,[end]:true}));
    click('menu');click('load');click('restore');
    assert(modal.open);
    assert.equal(modal.className,end);
    assert.equal(document.activeElement,title);
    assert.equal(title.tabIndex,-1);
    assert.equal(modal.scrollTop,0);
  });
}

for(const cmd of ['load','reset']){
  test(cmd+' confirmation keeps Cancel as the default',async()=>{
    const {game,document,modal,saves,click,cancel}=await setup();
    saves.set(slot,JSON.stringify(game.s));
    click('menu');
    document.activeElement=null;
    click(cmd);
    assert.equal(modal.className,cmd);
    assert.match(modal.innerHTML,/<button [^>]*class="choice primary"[^>]*data-cmd="close"[^>]*>Cancel<\/button>/);
    assert.equal(document.activeElement,cancel);
  });
}
