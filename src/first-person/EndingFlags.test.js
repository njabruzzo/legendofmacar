'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const field of ['dead','won','set'])for(const value of ['false','0',' False ',' 0 ',{},[],2,'unknown']){
  test('Invalid or false '+field+'='+value+' does not end an expedition or prepare the altar',async()=>{
    const {game}=await boot();
    const s=game.s;
    (field==='set'?s.flags:s)[field]=value;
    if(field==='set')s.smashes=5;
    const data=new Map([[id,JSON.stringify(s)]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    for(let i=0;i<2;i++){
      const h=await boot({localStorage});
      const g=h.game;
      assert(!g.s.dead&&!g.s.won&&!g.s.flags.set);
      assert.equal(g.s.smashes,0);
      const day=g.s.days;
      g.command('camp');
      assert.equal(g.s.days,day+1);
      h.listeners.pagehide({});
      const saved=JSON.parse(data.get(id));
      assert.equal((field==='set'?saved.flags:saved)[field],false);
    }
  });
}

test('Completed ritual and actual death survive recovery',async()=>{
  const {game}=await boot();
  for(const field of ['dead','won']){
    const raw=JSON.stringify({...game.s,[field]:true});
    const {game:g}=await boot({localStorage:{getItem:k=>k===id?raw:null,setItem(){}}});
    assert.equal(g.s[field],true);
    if(field==='won')assert.equal(g.s.smashes,7);
  }
});

test('Legacy prepared altar keeps five completed strikes',async()=>{
  const {game}=await boot();
  game.s.flags.set='1';
  game.s.smashes=5;
  const raw=JSON.stringify(game.s);
  const {game:g}=await boot({localStorage:{getItem:k=>k===id?raw:null,setItem(){}}});
  assert.equal(g.s.flags.set,true);
  assert.equal(g.s.smashes,5);
  assert.equal(g.altarTeeth,2);
});
