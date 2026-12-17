'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

test('Room history stays floor-specific and retains unknown ids over consecutive saves',async()=>{
  const {game}=await boot();
  game.floor.lever=true;
  game.travel(2);
  assert.equal(game.s.n,2);
  const first=game.s.floors[1],second=game.s.floors[2];
  const id=String(game.maps[1].length);
  assert(Number(id)<game.maps[2].length);
  first.searched=['0',id,'999'];
  second.searched=[id,Number(id),'999'];
  const key='legendofmacar.underworld.book1.v2';
  const data=new Map([[key,JSON.stringify(game.s)]]);
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  for(let i=0;i<2;i++){
    const h=await boot({localStorage});
    h.listeners.pagehide({});
    const {floors}=JSON.parse(data.get(key));
    assert.deepEqual(floors[1].searched,[0,id,'999']);
    assert.deepEqual(floors[2].searched,[Number(id),'999']);
  }
});
