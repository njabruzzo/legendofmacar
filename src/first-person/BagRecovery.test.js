'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

test('Partial inventories keep one-time search rewards across primary and checkpoint reloads',async()=>{
  const {game:g}=await boot();
  const bytes=JSON.stringify({...g.s,bag:{ale:' 7 ',barley:'20',resin:null,token:'kept'}});
  for(const slot of [id,id+'.checkpoint']){
    const data=new Map([[slot,bytes]]);
    if(slot===id)data.set(id+'.safe',JSON.stringify(g.s));
    const localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
    const run=await boot({localStorage});
    run.game.rng=()=>.9;
    const search=host=>host.listeners.click({target:{closest:()=>({dataset:{cmd:'search'}})},detail:0});
    search(run);
    const saved=JSON.parse(data.get(id));
    assert.equal(saved.bag.gp,6);
    assert.equal(saved.bag.potion,1);
    assert.equal(saved.bag.rations,1);
    assert.equal(saved.bag.resin,1);
    assert.equal(saved.bag.barley,21);
    assert.equal(saved.bag.ale,7);
    assert.equal(saved.bag.token,'kept');
    assert.deepEqual(saved.floors[1].searched,[0]);
    if(slot!==id)assert.equal(data.get(slot),bytes);
    const restored=await boot({localStorage});
    search(restored);
    assert.deepEqual(JSON.parse(data.get(id)).bag,saved.bag);
  }
});

test('Only whole nonnegative stock counts survive damage without a starter refill',async()=>{
  const {game:g}=await boot();
  for(const [value,expected] of [[0,0],[71,71],['004',4],[' 004\t',4],['4 2',0],[' 5e2 ',0],[' ',0],[undefined,0],[null,0],[-5,0],
    [1.5,0],[true,0],['-3',0],['5e2',0],[{},0],[[8],0],[1e30,0]]){
    const bag=Object.fromEntries(Object.keys(g.s.bag).map(key=>[key,value]));
    const bytes=JSON.stringify({...g.s,bag});
    const {game}=await boot({localStorage:{getItem:key=>key===id?bytes:null,setItem(){}}});
    for(const key of Object.keys(bag))assert.equal(game.s.bag[key],expected,key);
    game.treasure();
    for(const key of Object.keys(bag))assert(Number.isSafeInteger(game.s.bag[key]),key);
  }
});
