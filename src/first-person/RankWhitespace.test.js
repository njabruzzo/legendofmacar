'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const slot of [id,id+'.checkpoint']){
  test('Padded ranks and rune counts survive a second load from '+slot,async()=>{
    const {game}=await boot();
    const state=game.s;
    state.focus=' 2 ';
    state.talents={might:' 1',vigor:'2\t',lore:' 0 '};
    state.party[0].max=0;
    const raw=JSON.stringify(state);
    const data=new Map([[slot,raw]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const baseline=await boot({localStorage:{getItem:k=>k===id?JSON.stringify({...state,focus:2,talents:{might:1,vigor:2,lore:0}}):null,setItem(){}}});
    for(let i=0;i<2;i++){
      const {game:g,listeners}=await boot({localStorage});
      assert.equal(g.s.focus,2);
      assert.deepEqual({...g.s.talents},{might:1,vigor:2,lore:0});
      assert.equal(g.s.party[0].max,baseline.game.s.party[0].max);
      assert.equal(g.staminaRate,baseline.game.staminaRate);
      listeners.pagehide({});
    }
    if(slot!==id)assert.equal(data.get(slot),raw);
  });
}

test('Rank and focus text still require one digit in range',async()=>{
  const {game}=await boot();
  for(const value of [' 4 ',' 2e0 ',' 01 ',' ',' 1.5 ']){
    const raw=JSON.stringify({...game.s,focus:value,talents:{might:value}});
    const {game:g}=await boot({localStorage:{getItem:k=>k===id?raw:null,setItem(){}}});
    assert.equal(g.s.focus,0);
    assert.equal(g.s.talents.might,0);
  }
});
