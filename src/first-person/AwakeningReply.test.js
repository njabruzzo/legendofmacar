'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [true,false])test('Awakening replies match the active controls, touch='+coarse,async()=>{
  const {game:g,listeners,elements,frame}=await boot({coarse});
  for(const [art,reply] of [['pordoom','Decide later in the journal'],['fendur','Continue'],
    ['orbo','Continue'],['talpor','“Talpor.”']]){
    const body=g.items.find(o=>o.act===art);
    Object.assign(g.p,{x:body.x,y:body.y+1.2,yaw:0});
    g.command('use');
    for(let i=0;i<18;i++)frame(100);
    assert.equal(elements.modal.className,'speech');
    assert(elements.modal.innerHTML.includes(reply+(coarse?'':' · E')));
    if(coarse){
      assert(!elements.modal.innerHTML.includes(' · E'));
      listeners.click({target:{closest:()=>({dataset:{cmd:'close'}})},detail:1});
    }else listeners.keydown({key:'e',preventDefault(){}});
    assert.equal(elements.modal.open,false);
  }
  assert.equal(g.allies,4);
});
