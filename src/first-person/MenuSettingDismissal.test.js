'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
const options='legendofmacar.underworld.book1.v2.options';

for(const [cmd,key,expected] of [
  ['style','creatures','Painted'],['sound','sound',false],
  ['speed','speed','Fast'],['motion','quiet',true],['graphics','software',true]
]){
  test('Dismissing the menu rejects delayed '+cmd+' changes until a fresh activation',async()=>{
    const data=new Map();
    const {listeners,elements}=await boot({coarse:true,localStorage:{
      getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
    }});
    const click=button=>listeners.click({detail:1,target:{closest:()=>button}});
    const open=()=>click({dataset:{cmd:'menu'}});
    const stale={dataset:{cmd}},fresh={dataset:{cmd}};
    open();
    elements.modal.contains=b=>b===stale;
    click({dataset:{cmd:'close'}});
    const initial=data.get(options);
    click(stale);
    assert.equal(elements.modal.open,false);
    assert.equal(data.get(options),initial);
    open();
    elements.modal.contains=b=>b===fresh;
    click(stale);
    assert.equal(data.get(options),initial);
    click(fresh);
    assert.equal(JSON.parse(data.get(options))[key],expected);
    assert.equal(elements.modal.open,true);
  });
}

for(const channel of ['music','ambience','effects']){
  test('Only the current menu slider can change saved '+channel+' volume',async()=>{
    const data=new Map();
    const {listeners,elements:{modal}}=await boot({localStorage:{
      getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
    }});
    const click=cmd=>listeners.click({detail:1,target:{closest:()=>({dataset:{cmd}})}});
    const slider=value=>({dataset:{level:channel},value,nextElementSibling:{textContent:'100%'}});
    const stale=slider('0'),fresh=slider('37');
    click('menu');
    modal.contains=node=>node===stale;
    click('close');
    assert(!modal.open);
    const initial=data.get(options);
    modal.events.input({target:stale});
    assert.equal(data.get(options),initial);
    click('menu');
    modal.contains=node=>node===fresh;
    modal.events.input({target:stale});
    assert.equal(data.get(options),initial);
    assert.equal(stale.nextElementSibling.textContent,'100%');
    modal.events.input({target:fresh});
    assert.equal(JSON.parse(data.get(options)).levels[channel],37);
    assert.equal(fresh.nextElementSibling.textContent,'37%');
  });
}
