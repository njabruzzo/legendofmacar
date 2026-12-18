'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const coarse of [false,true]){
  test((coarse?'Touch':'Keyboard')+' journal opens despite a damaged chronicle entry',async()=>{
    const {game}=await boot();
    const log=['Before <the gate>',{toString:null},null,['broken'],'After & beyond'];
    const raw=JSON.stringify({...game.s,log,days:19});
    const data=new Map([[id,raw]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const {game:g,listeners,elements}=await boot({coarse,localStorage});
    if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'journal'}})},detail:1});
    else listeners.keydown({key:'j',preventDefault(){}});
    assert.match(elements.modal.innerHTML,/Before &lt;the gate>[\s\S]*After &amp; beyond/);
    assert.doesNotMatch(elements.modal.innerHTML,/<p>broken<\/p>|<p>null<\/p>/);
    assert.equal(g.s.days,19);
    listeners.pagehide({});
    assert.deepEqual(JSON.parse(data.get(id)).log,log);
  });
}
