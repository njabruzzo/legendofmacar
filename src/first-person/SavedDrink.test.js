'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const first of ['ale','potion'])for(const combat of [true,false]){
  test('Restore shared drink recovery after '+first+', combat='+combat,async()=>{
    const data=new Map();
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const h=await boot({localStorage});
    const g=h.game;
    g.rng=()=>0;
    g.s.party[0].hp=1;
    if(combat)g.alert(g.mobs[0].ix);
    g.command(first);
    for(let i=0;i<12;i++)g.tick(.02);
    const remaining=g.timers.brew;
    assert(remaining>1&&remaining<1.45);
    h.listeners.pagehide({});
    const {game:loaded}=await boot({localStorage});
    assert.equal(loaded.timers.brew,remaining);
    const stock=loaded.s.bag.potion;
    loaded.command('potion');
    assert.equal(loaded.s.bag.potion,stock);
    assert.match(loaded.message,/before drinking again/);
    for(let i=0;i<62;i++)loaded.tick(.02);
    assert.equal(loaded.s.brewSeconds,undefined);
    loaded.command('potion');
    assert.equal(loaded.s.bag.potion,stock-1);
  });
}

test('Ignore invalid and absent drink timers and clear recovery at camp',async()=>{
  const {game:g}=await boot();
  for(const value of [undefined,null,'1',-1,1.46,{toString:null}]){
    g.s.brewSeconds=value;
    g.reload();
    assert.equal(g.timers.brew,0);
    assert.equal(g.s.brewSeconds,undefined);
  }
  g.s.party[0].hp=1;
  g.command('ale');
  assert(g.timers.brew>0);
  g.command('camp');
  assert.equal(g.timers.brew,0);
  assert.equal(g.s.brewSeconds,undefined);
});
