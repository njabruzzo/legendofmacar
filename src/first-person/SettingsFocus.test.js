'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

test('Repeated keyboard activation of graphics and motion settings keeps the menu control mounted',async()=>{
  const saved=new Map();
  const h=await bootPlay({localStorage:{getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)}});
  h.listeners.keydown({key:'Escape',preventDefault(){}});
  const modal=h.elements.modal,original=modal.innerHTML;
  const controls={};
  for(const cmd of ['style','speed','motion']){
    controls[cmd]={textContent:'',setAttribute(key,value){this[key]=value;}};
  }
  modal.querySelector=selector=>Object.entries(controls).find(([cmd])=>selector==='[data-cmd="'+cmd+'"]')?.[1]??null;
  for(const [cmd,label] of [
    ['style','Creatures · Painted'],['style','Creatures · Prototype'],['style','Creatures · Hybrid'],
    ['speed','Look speed · Fast'],['speed','Look speed · Slow'],['speed','Look speed · Normal'],
    ['motion','Motion reduced'],['motion','Motion full']
  ]){
    h.listeners.click({detail:0,target:{closest:()=>({dataset:{cmd}})}});
    assert.equal(modal.innerHTML,original,'Do not replace the menu and its focused control');
    assert.equal(controls[cmd].textContent,label);
    assert.equal(controls[cmd]['aria-label'],label);
    assert.equal(modal.open,true);
  }
  const options=JSON.parse([...saved].find(([k])=>k.endsWith('.options'))[1]);
  assert.equal(options.creatures,'Hybrid');
  assert.equal(options.speed,'Normal');
  assert.equal(options.quiet,false);
});
