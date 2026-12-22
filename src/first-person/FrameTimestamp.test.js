'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

test('An infinite RAF timestamp cannot freeze periodic HUD refresh or autosave',async()=>{
  const id='legendofmacar.underworld.book1.v2',data=new Map();
  const {game:g,elements,frameAt}=await boot({localStorage:{
    getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)
  }});
  frameAt(100);
  frameAt(Infinity);
  const party=elements.party.innerHTML;
  g.s.party[0].hp--;
  g.s.days=17;
  frameAt(200);
  assert.notEqual(elements.party.innerHTML,party);
  frameAt(2500);
  assert.equal(JSON.parse(data.get(id)).days,17);
});

for(const bad of [NaN,Infinity,-Infinity,-1000,75,'5000',null]){
  test('Ignore RAF timestamp '+String(bad)+' and retain the last valid frame',async()=>{
    const {game:g,frameAt,view}=await boot();
    const samples=[];
    view.adapt=ms=>samples.push(ms);
    frameAt(100);
    frameAt(130);
    const before=g.time;
    frameAt(bad);
    assert.equal(g.time,before);
    frameAt(150);
    assert.ok(Math.abs(g.time-before-.02)<1e-9);
    assert.deepEqual(samples,[0,30,20]);
  });
}
