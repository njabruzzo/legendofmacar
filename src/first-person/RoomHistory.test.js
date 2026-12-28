'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const padded of [false,true])test('Decimal room ids cannot reopen a searched cache across two reloads, padded='+padded,async()=>{
  const id='legendofmacar.underworld.book1.v2';
  const {game}=await boot();
  game.floor.searched=['0'];
  game.floor.visited=[0,'0','01',1];
  game.floor.looted=['2',2];
  game.floor.cleared=['3',3];
  if(padded)for(const field of ['searched','visited','looted','cleared']){
    game.floor[field]=game.floor[field].map(id=>`\t ${id} \n`);
  }
  const data=new Map([[id,JSON.stringify(game.s)]]);
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  for(let i=0;i<2;i++){
    const {game:g,listeners}=await boot({localStorage});
    g.rng=()=>.95;
    g.command('search');
    assert.equal(JSON.stringify(g.s.bag),JSON.stringify(game.s.bag));
    assert.deepEqual(Array.from(g.floor.searched),[0]);
    assert.deepEqual(Array.from(g.floor.visited),[0,1]);
    assert.deepEqual(Array.from(g.floor.looted),[2]);
    assert.deepEqual(Array.from(g.floor.cleared),[3]);
    listeners.pagehide({});
  }
});

test('Non-numeric values never mark the entrance as searched',async()=>{
  const {game}=await boot();
  game.floor.searched=[null,false,'',' ','0.0','0x0','future'];
  const raw=JSON.stringify(game.s);
  const {game:g}=await boot({localStorage:{getItem:k=>k.endsWith('.v2')?raw:null,setItem(){}}});
  g.rng=()=>.95;
  g.command('search');
  g.command('search');
  assert.equal(g.s.bag.gp,game.s.bag.gp+6);
  assert(g.floor.searched.includes('future'));
});
