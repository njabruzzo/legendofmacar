'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

async function restore(pin){
  const {game}=await boot();
  game.floor.pin=pin;
  game.s.days=27;
  const raw=JSON.stringify(game.s);
  return boot({localStorage:{getItem:k=>k===id?raw:null,setItem(){}}});
}

test('A distant text marker appears on the map and can be removed in one click',async()=>{
  const {game}=await boot();
  const ix=game.world.areas.find(a=>a.ix&&!a.exits.includes(0)).ix;
  const {game:g,listeners,elements}=await restore(String(ix));
  listeners.keydown({key:'m',preventDefault(){}});
  assert(elements.modal.innerHTML.includes('data-cmd="pin" data-arg="'+ix+'"'));
  assert.equal(g.guide.ix,ix);
  listeners.click({target:{closest:()=>({dataset:{cmd:'pin',arg:String(ix)}})},detail:1});
  assert.equal(g.floor.pin,undefined);
});

for(const pin of ['0','length','constructor',-1,9999,{toString:null}]){
  test('Arrived or invalid marker restores automatic guidance '+JSON.stringify(pin),async()=>{
    const {game}=await boot();
    const {game:g}=await restore(pin);
    assert.equal(g.s.days,27);
    assert.equal(g.floor.pin,undefined);
    assert.equal(g.guide?.name,game.guide.name);
  });
}
