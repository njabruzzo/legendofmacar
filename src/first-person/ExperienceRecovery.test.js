'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');
const saveId='legendofmacar.underworld.book1.v2';
const checkpoint=saveId+'.checkpoint';

async function resume(state,slot=saveId,backup=null){
  const bytes=JSON.stringify(state);
  const data=new Map([[slot,bytes]]);
  if(backup)data.set(saveId+'.safe',JSON.stringify(backup));
  const localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
  const {game,listeners}=await bootPlay({localStorage});
  const command=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
  command('journal');
  command('close');
  if(slot===checkpoint)assert.equal(data.get(slot),bytes);
  return game;
}

test('Damaged XP leaves the journal, expedition and future awards usable',async()=>{
  const {game}=await bootPlay();
  const safe=JSON.parse(JSON.stringify(game.s));
  game.xp(5200);
  game.s.bag.gp=237;
  const hp=game.s.party[0].max;
  for(const xp of [null,undefined,-5,'broken',true,{},[]]){
    for(const slot of [saveId,checkpoint]){
      const restored=await resume({...game.s,xp},slot,slot===saveId?safe:null);
      assert.equal(restored.s.bag.gp,237);
      assert.equal(restored.s.xp,8001);
      assert.equal(restored.s.lv,4);
      assert.equal(restored.s.party[0].max,hp);
      restored.xp(10000);
      assert.equal(restored.s.xp,18001);
      assert.equal(restored.s.lv,5);
      assert.equal(restored.s.party[0].max,hp+8);
    }
  }
});

test('Recover level from XP without granting level rewards again or losing legacy progress',async()=>{
  const {game}=await bootPlay();
  for(const xp of [4001,8000,8001,18001,35001,70001,125001,250001,500001,510001]){
    game.xp(xp-game.s.xp);
    const {lv,party}=game.s;
    for(const value of [lv,undefined,null,'bad',-1,4.5,99]){
      const restored=await resume({...game.s,lv:value,eye:undefined});
      assert.equal(restored.s.lv,lv);
      assert.equal(restored.s.xp,xp);
      assert.equal(restored.s.party[0].max,party[0].max);
    }
  }
  const repaired=await resume({...game.s,xp:null,lv:null});
  assert.equal(repaired.s.xp,4001);
  assert.equal(repaired.s.lv,3);
});
