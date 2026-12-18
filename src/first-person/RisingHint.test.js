'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('The rising spirit takes priority over old directions, touch='+coarse,async()=>{
  const data=new Map();
  const {game:g,frame,listeners,elements}=await boot({coarse,localStorage:{
    getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
  }});
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  for(const [art,name] of [['pordoom','Pordum'],['fendur','Fendur'],['orbo','Orbo'],['talpor','Talpor']]){
    const item=g.items.find(a=>a.act===art);
    Object.assign(g.p,{x:item.x,y:item.y+1.2,yaw:0});
    click('use');
    frame(100);
    assert.equal(elements.hint.innerHTML,name+'’s spirit rises');
    assert(!elements.modal.open);
    for(let i=0;i<16&&!elements.modal.open;i++)frame(100);
    assert.equal(elements.modal.className,'speech');
    click('close');frame(100);
    assert.doesNotMatch(elements.hint.innerHTML,/spirit rises/);
    if(art==='pordoom')assert.match(elements.hint.innerHTML,/Split stone unlocked/);
  }
});
