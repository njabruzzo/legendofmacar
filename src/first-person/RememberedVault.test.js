'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Solo vault clue recalls a searched wall, touch='+coarse,async()=>{
  const {game:g,listeners,elements}=await boot({coarse});
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  function read(){
    if(coarse)click('use');else listeners.keydown({key:'e',preventDefault(){}});
    assert.equal(elements.modal.className,'remains');
    const html=elements.modal.innerHTML;
    click('close');
    return html;
  }
  g.command('search');
  assert(g.floor.searched.includes(0));
  g.s.ix=1;
  Object.assign(g.p,{x:31.26,y:50.8,yaw:-Math.PI/2});
  const before=JSON.stringify(g.s);
  const clue=read();
  assert.match(clue,/west wall/);
  assert.doesNotMatch(clue,/Search the room/);
  assert.equal(JSON.stringify(g.s),before);
  g.floor.open[0]=true;
  assert.match(read(),/west wall is open/);
});
