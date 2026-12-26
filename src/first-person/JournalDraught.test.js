'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Searched wall stays in the journal until opened, touch='+coarse,async()=>{
  const data=new Map(),localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  let h=await boot({coarse,localStorage});
  const click=(cmd,arg)=>h.listeners.click({detail:1,target:{closest:()=>({dataset:{cmd,arg}})}});
  function checkClue(expected){
    for(const panel of ['map','journal']){
      click(panel);
      assert.equal(/Draught · West wall/i.test(h.elements.modal.innerHTML),expected,panel);
      click('close');
    }
  }
  checkClue(false);
  h.game.roll=()=>1;
  const timber=h.game.s.bag.timber;
  if(coarse){click('menu');click('search','room-1-0');}
  else h.listeners.keydown({key:'f',preventDefault(){}});
  assert.equal(h.game.s.bag.timber,timber+1);
  checkClue(true);
  h.listeners.pagehide({});
  h=await boot({coarse,localStorage});
  const g=h.game;
  checkClue(true);
  g.roll=()=>assert.fail('A repeat search must not roll again');
  const bag={...g.s.bag};
  g.command('search');
  assert.deepEqual({...g.s.bag},bag);
  checkClue(true);
  Object.assign(g.p,{x:27,y:64,yaw:-Math.PI/2});
  assert.equal(g.nearby()?.act,'panel');
  g.command('use');
  assert(g.floor.open[0]);
  checkClue(false);
});
