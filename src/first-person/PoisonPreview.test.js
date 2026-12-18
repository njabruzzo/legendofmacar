'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const dead of [false,true])test('Checkpoint warns of remaining poison before replacing progress, dead='+dead,async()=>{
  const {game}=await boot();
  const checkpoint=JSON.parse(JSON.stringify(game.s));
  checkpoint.party[0].hp=3;
  // Older checkpoints may encode flags as strings.
  if(dead){game.s.dead=true;game.s.party[0].hp=0;}
  for(const flag of [false,'false'])for(const [seconds,loss] of [[3.1,4],[2,2],[.01,2],[0,0],[8,0],['4',0]]){
    checkpoint.dead=flag;
    checkpoint.won=flag;
    checkpoint.poisonSeconds=seconds;
    const data=new Map([[id,JSON.stringify(game.s)],[id+'.checkpoint',JSON.stringify(checkpoint)]]);
    const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
    const click=cmd=>h.listeners.click({detail:0,target:{closest:()=>({dataset:{cmd}})}});
    const before=new Map(data);
    if(!dead){click('menu');click('load');}
    const text=h.elements.modal.innerHTML;
    if(loss)assert(text.includes('Checkpoint poison · '+loss+' HP at risk'));
    else assert.doesNotMatch(text,/Checkpoint poison/);
    assert.equal(text.includes('Can be fatal'),loss>=3);
    assert.deepEqual(data,before);
  }
});
