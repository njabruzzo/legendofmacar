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

test('A missing health limit keeps the current expedition ahead of an older backup',async()=>{
  const {game}=await boot();
  const backup=JSON.stringify(game.s);
  game.xp(18001-game.s.xp);
  game.train('vigor');
  game.s.bag.gp=417;
  for(const lv of [5,'5'])for(const index of [0,1,2,3,4])for(const max of [null,undefined]){
    assert.equal(game.s.lv,5);
    const state=JSON.parse(JSON.stringify(game.s));
    state.lv=lv;
    Object.assign(state.party[index],{max,hp:index?0:7,up:true});
    const data=new Map([[id,JSON.stringify(state)],[id+'.safe',backup]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    for(let pass=0;pass<2;pass++){
      const h=await boot({localStorage});
      const member=h.game.s.party[index];
      assert.equal(h.game.s.bag.gp,417);
      assert.equal(member.max,game.s.party[index].max);
      assert.equal(member.hp,index?0:7);
      h.listeners.pagehide({});
    }
  }
});

test('Ambiguous health damage keeps backup recovery and archives the original bytes',async()=>{
  const {game}=await boot();
  const backup=JSON.stringify(game.s);
  for(const damage of ['two limits','current hp','level','conflicting text','object']){
    const state=JSON.parse(backup);
    state.bag.gp=417;
    delete state.party[1].max;
    if(damage==='two limits')delete state.party[2].max;
    if(damage==='current hp')delete state.party[1].hp;
    if(damage==='level')delete state.lv;
    if(damage==='conflicting text')state.lv='5';
    if(damage==='object')state.party[1].max={};
    const raw=JSON.stringify(state);
    const data=new Map([[id,raw],[id+'.safe',backup]]);
    const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
    assert.equal(h.game.s.bag.gp,game.s.bag.gp);
    assert.equal(data.get(id+'.recovery'),raw);
  }
});

test('Restore a legacy checkpoint with one absent cap without rewriting its bytes',async()=>{
  const {game}=await boot();
  const primary=JSON.stringify(game.s);
  game.xp(18001-game.s.xp);
  const state=JSON.parse(JSON.stringify(game.s));
  state.lv='5';
  state.bag.gp=417;
  delete state.party[2].max;
  const checkpoint=id+'.checkpoint',raw=JSON.stringify(state);
  const data=new Map([[id,primary],[checkpoint,raw]]);
  const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
  for(const cmd of ['menu','load','restore'])
    h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
  assert.equal(h.game.s.bag.gp,417);
  assert.equal(h.game.s.party[2].max,game.s.party[2].max);
  assert.equal(data.get(checkpoint),raw);
});

for(const cap of ['intact','zero','absent'])test('Apply a pending party award once with a legacy level and '+cap+' cap',async()=>{
  const {game}=await boot();
  game.xp(18001-game.s.xp);
  const expected=JSON.parse(JSON.stringify(game.s));
  game.xp(35001-game.s.xp);
  expected.xp=35001;
  expected.lv='5';
  if(cap==='absent')delete expected.party[1].max;
  if(cap==='zero')expected.party[1].max=0;
  const data=new Map([[id,JSON.stringify(expected)]]);
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  for(const level of [5,6]){
    const h=await boot({localStorage});
    assert.equal(h.game.s.lv,level);
    h.game.xp(1);
    assert.equal(h.game.s.lv,6);
    assert.deepEqual(Array.from(h.game.s.party,p=>p.max),Array.from(game.s.party,p=>p.max));
    h.listeners.pagehide({});
  }
});
