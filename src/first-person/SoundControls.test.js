'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const bootPlay=require('./PlayHarness');

async function setup(){
  let saved;
  const {listeners,elements}=await bootPlay({localStorage:{
    getItem(){return null;},
    setItem(key,value){if(key.endsWith('.options'))saved=JSON.parse(value);}
  }});
  const key=(key,overrides={})=>listeners.keydown({key,preventDefault(){},...overrides});
  const modal=elements.modal;
  key('Escape');
  assert.match(modal.innerHTML,/data-cmd="sound"[^>]*aria-label="Sound on"/);
  const sound={dataset:{cmd:'sound'},textContent:'Sound on',setAttribute(name,value){this[name]=value;}};
  let focused=sound;
  modal.querySelector=selector=>{
    if(selector==='[data-cmd="sound"]')return sound;
    if(selector==='.primary:not(:disabled)')return {focus(){focused={dataset:{cmd:'close'}};}};
    return null;
  };
  modal.scrollTop=175;
  const activate=()=>listeners.click({detail:0,target:{closest:()=>focused}});
  return {key,modal,sound,activate,muted:()=>saved?.sound===false};
}

test('Sound can be toggled twice by keyboard without moving to Resume',async()=>{
  const {modal,sound,activate,muted}=await setup();
  activate();
  assert.equal(muted(),true);
  assert.equal(modal.scrollTop,175);
  assert.equal(sound.textContent,'Sound off');
  assert.equal(sound['aria-label'],'Sound off');
  activate();
  assert.equal(modal.open,true);
  assert.equal(muted(),false);
  assert.equal(sound.textContent,'Sound on');
  assert.equal(sound['aria-label'],'Sound on');
});

test('V mutes while mixing, without a repeat or browser paste toggling it back',async()=>{
  const {key,modal,sound,muted}=await setup();
  const target={type:'range'};
  key('v',{target});
  assert.equal(muted(),true);
  key('v',{target,repeat:true});
  key('v',{target,ctrlKey:true});
  key('v',{target,metaKey:true});
  assert.equal(muted(),true);
  assert.equal(sound.textContent,'Sound off');
  assert.equal(modal.scrollTop,175);
  key('v',{target});
  assert.equal(muted(),false);
  assert.equal(modal.open,true);
});

test('A first mute gesture leaves the audio engine dormant',async()=>{
  let starts=0;
  const {listeners}=await bootPlay({audio:{AudioContext:class{
    constructor(){starts++;throw Error('Audio should not start on mute');}
  }}});
  listeners.keydown({key:'v',preventDefault(){}});
  assert.equal(starts,0);
});
