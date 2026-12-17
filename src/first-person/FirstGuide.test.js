'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const [art,name,power] of [
  ['pordoom','Pordum','Split stone'],['fendur','Fendur','Deadeye'],
  ['orbo','Orbo','Shield wall'],['talpor','Talpor','Stone prayer']
]){
  test((coarse?'Touch':'Keyboard')+' first awakening teaches '+name+'’s power',async()=>{
    const {game:g,listeners,elements,frame}=await boot({coarse});
    const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    const body=g.items.find(o=>o.act===art);
    Object.assign(g.p,{x:body.x,y:body.y+1.2,yaw:0});
    frame();
    const interact=()=>listeners.keydown({key:'e',preventDefault(){}});
    if(coarse)click('use');else interact();
    for(let i=0;i<34&&!elements.modal.open;i++)frame();
    assert(elements.modal.open);
    if(coarse)click('close');else interact();
    const hint=elements.hint.innerHTML;
    assert(hint.includes(power+' unlocked'));
    assert(hint.includes(name+'’s directions'));
    assert(hint.includes('compass diamond'));
    assert(hint.includes(coarse?'Menu → Gather company':'X · Gather kin'));
    click('dismissGuide');
    assert(!elements.hint.innerHTML.includes('unlocked'));
  });
}
