'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('Journal counts each tooth once across restored acquisition lists',async()=>{
  const id='legendofmacar.underworld.book1.v2';
  const {game:{s}}=await boot();
  const first='grond_tooth_electrum',second=first+'_2';
  s.found=[first,first,'holy_hammer'];
  s.altar=[second,second,first,'unrecognized',null];
  const data=new Map([[id,JSON.stringify(s)]]);
  const {listeners,elements}=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
  listeners.keydown({key:'j',preventDefault(){}});
  assert.ok(elements.modal.innerHTML.includes('Electrum teeth carried / at altar</span><strong>1 / 1</strong>'));
  listeners.pagehide({});
  const saved=JSON.parse(data.get(id));
  assert.deepEqual(saved.found,s.found);
  assert.deepEqual(saved.altar,s.altar);
});
