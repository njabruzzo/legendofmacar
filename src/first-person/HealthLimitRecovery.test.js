'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

test('A damaged health limit cannot turn potions into damage',async()=>{
  const {game}=await boot();
  const hp=game.s.party[0].hp,potions=game.s.bag.potion;
  for(const max of [-1,0,hp-1]){
    game.s.party[0].max=max;
    const data=new Map([[id,JSON.stringify(game.s)]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const h=await boot({localStorage});
    h.game.command('potion');
    assert.equal(h.game.s.party[0].hp,hp);
    assert.equal(h.game.s.bag.potion,potions);
    h.listeners.pagehide({});
    assert.equal((await boot({localStorage})).game.s.party[0].max,hp);
  }
});

test('Recover level and vigor limits without healing or reviving the party',async()=>{
  const {game}=await boot();
  const s=game.s;
  s.lv=5;
  s.talents.vigor=2;
  const expected=s.party.map((p,i)=>p.max+(i?10:28));
  for(const p of s.party)Object.assign(p,{up:true,max:0,hp:0});
  s.party[0].hp=9;
  s.party[2].hp=expected[2]+1;
  s.party[4].max=expected[4]+5;
  const raw=JSON.stringify(s);
  const {game:g}=await boot({localStorage:{getItem:k=>k===id?raw:null,setItem(){}}});
  expected[2]++;
  expected[4]+=5;
  assert.deepEqual(Array.from(g.s.party,p=>p.max),Array.from(expected));
  assert.deepEqual(Array.from(g.s.party,p=>p.hp),[9,0,expected[2],0,0]);
  g.command('potion');
  assert(g.s.party[0].hp>9);
});

test('A living Macar remains eligible for potions and camp after a damaged roster flag',async()=>{
  const {game}=await boot();
  for(const flag of [false,undefined,0]){
    Object.assign(game.s.party[0],{up:flag,hp:9});
    const raw=JSON.stringify(game.s);
    const {game:g}=await boot({localStorage:{getItem:k=>k===id?raw:null,setItem(){}}});
    g.command('potion');
    assert(g.s.party[0].hp>9);
    g.command('camp');
    assert.equal(g.s.party[0].hp,g.s.party[0].max);
    assert(g.s.party.slice(1).every(p=>!p.up));
  }
});
