'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const history of [true,42,{},'broken',['ring',2]]){
  test('Camp remains playable after loading tale history '+JSON.stringify(history),async()=>{
    const {game}=await boot();
    game.s.party[2].up=true;
    game.s.flags.tales=history;
    const raw=JSON.stringify(game.s);
    const {game:g}=await boot({localStorage:{getItem:k=>k===id?raw:null,setItem(){}}});
    const day=g.s.days;
    if(Array.isArray(history))assert.equal(g.campStory,undefined);
    else assert.match(g.campStory,/Fendur/);
    g.command('camp');
    assert.equal(g.s.days,day+1);
    assert.equal(g.campStory,undefined);
    assert.deepEqual(Array.from(g.s.flags.tales),Array.isArray(history)?history:[2]);
  });
}
