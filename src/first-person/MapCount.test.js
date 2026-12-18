'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('A full survey counts only present rooms and preserves unknown history',async()=>{
  const {game}=await boot();
  const count=game.rooms.length;
  const visited=[...game.world.areas.map(a=>a.ix),count+40,'future'];
  game.floor.visited=visited;
  const id='legendofmacar.underworld.book1.v2';
  const data=new Map([[id,JSON.stringify(game.s)]]);
  const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
  h.listeners.keydown({key:'m',preventDefault(){}});
  const survey=h.elements.modal.innerHTML.match(/(\d+) \/ (\d+) explored/);
  assert.deepEqual(survey?.slice(1).map(Number),[count,count]);
  h.listeners.pagehide({});
  assert.deepEqual(JSON.parse(data.get(id)).floors[1].visited,visited);
});
