'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const event of ['pagehide','visibilitychange','blur','first blur']){
  test('Lifecycle event '+event+' cannot replay an unchanged save during storage propagation',async()=>{
    const data=new Map();
    let writes=0;
    const localStorage={getItem:k=>data.get(k)??null,setItem(k,v){
      if(k===id)writes++;
      data.set(k,v);
    }};
    const h=await boot({localStorage});
    if(event==='first blur')h.listeners.pagehide({});else h.listeners.blur();
    const prior=data.get(id);
    const latest=JSON.stringify({...JSON.parse(prior),days:42});
    data.set(id,latest);
    // This renderer still sees its old snapshot while the peer has committed.
    localStorage.getItem=k=>k===id?prior:data.get(k)??null;
    const before=writes;
    h.document.hidden=true;
    h.listeners[event==='first blur'?'blur':event]({});
    assert.equal(writes,before);
    assert.equal(data.get(id),latest);
  });
}

test('A changed expedition still saves on pagehide after pausing',async()=>{
  const data=new Map();
  const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
  h.listeners.blur();
  h.game.s.days=5;
  h.listeners.pagehide({});
  assert.equal(JSON.parse(data.get(id)).days,5);
});

test('A failed pause write is retried on pagehide',async()=>{
  const data=new Map();
  let fail=false;
  const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem(k,v){
    if(fail&&k===id)throw Error('quota');
    data.set(k,v);
  }}});
  h.listeners.pagehide({});
  h.game.s.days=12;
  fail=true;
  h.listeners.blur();
  assert.notEqual(JSON.parse(data.get(id)).days,12);
  fail=false;
  h.listeners.pagehide({});
  assert.equal(JSON.parse(data.get(id)).days,12);
});
