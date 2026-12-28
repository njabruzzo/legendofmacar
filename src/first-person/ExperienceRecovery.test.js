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
});

test('All four brothers preserve earned levels when both experience fields are lost',async()=>{
  const {game}=await bootPlay();
  const thresholds=[4001,8001,18001,35001,70001,125001,250001,500001];
  for(const [index,xp] of thresholds.entries()){
    game.xp(xp-game.s.xp);
    if(index===1)game.train('vigor');
    const damaged={...game.s,xp:null,lv:undefined};
    for(const slot of [saveId,checkpoint]){
      const restored=await resume(damaged,slot);
      assert.equal(restored.s.lv,index+3);
      assert.equal(restored.s.xp,xp);
      const award=index===7?10000:thresholds[index+1]-xp;
      restored.xp(award-1);
      assert.equal(restored.s.lv,index+3);
      restored.xp(1);
      assert.equal(restored.s.lv,Math.min(10,index+4));
      restored.s.party.forEach((member,i)=>{
        const gain=index===7?0:i?5:8;
        assert.equal(member.max,game.s.party[i].max+gain);
      });
    }
  }
  // A single altered brother cannot establish a reliable level.
  game.s.party[4].max-=5;
  const repaired=await resume({...game.s,xp:null,lv:null});
  assert.equal(repaired.s.xp,4001);
  assert.equal(repaired.s.lv,3);
});

test('Digit text preserves progress one XP before a level without replaying HP',async()=>{
  const {game}=await bootPlay();
  game.xp(18000-game.s.xp);
  const hp=game.s.party[0].max;
  for(const slot of [saveId,checkpoint]){
    for(const lv of [4,'4',undefined]){
      const restored=await resume({...game.s,xp:'18000',lv},slot);
      assert.equal(restored.s.xp,18000);
      assert.equal(restored.s.lv,4);
      assert.equal(restored.s.party[0].max,hp);
      restored.xp(1);
      assert.equal(restored.s.xp,18001);
      assert.equal(restored.s.lv,5);
      assert.equal(restored.s.party[0].max,hp+8);
    }
    for(const xp of ['4001','1e5','18000.5','9007199254740992','']){
      assert.equal((await resume({...game.s,xp},slot)).s.xp,8001);
    }
  }
});

test('Text level with a stale text counter keeps earned HP and level',async()=>{
  const {game}=await bootPlay();
  game.xp(18001-game.s.xp);
  for(const slot of [saveId,checkpoint]){
    const restored=await resume({...game.s,lv:'5',xp:'18000'},slot);
    assert.equal(restored.s.lv,5);
    assert.equal(restored.s.xp,18001);
    restored.xp(1);
    assert.equal(restored.s.party[0].max,game.s.party[0].max);
  }
});

test('Stale numeric XP cannot replay earned health after a reload',async()=>{
  const {game}=await bootPlay();
  game.xp(18001-game.s.xp);
  const health=Array.from(game.s.party,member=>member.max);
  for(const slot of [saveId,checkpoint])for(const lv of [5,'5',undefined]){
    const restored=await resume({...game.s,lv,xp:18000},slot);
    assert.equal(restored.s.lv,5);
    assert.equal(restored.s.xp,18001);
    restored.xp(1);
    assert.deepEqual(Array.from(restored.s.party,member=>member.max),health);
  }
});

test('A stale level cannot replay an award corroborated by XP and all four brothers',async()=>{
  const {game}=await bootPlay();
  game.xp(18001-game.s.xp);
  const limits=Array.from(game.s.party,m=>m.max);
  for(const slot of [saveId,checkpoint])for(const xp of [18001,'18001']){
    const restored=await resume({...game.s,lv:4,xp},slot);
    assert.equal(restored.s.lv,5);
    restored.xp(1);
    assert.deepEqual(Array.from(restored.s.party,m=>m.max),limits);
  }
});

test('Text level and three matching brothers survive a broken HP cap without duplicate awards',async()=>{
  const {game}=await bootPlay();
  game.xp(18001-game.s.xp);
  const limits=Array.from(game.s.party,m=>m.max);
  for(const slot of [saveId,checkpoint])for(const index of [1,2,3,4]){
    const state=JSON.parse(JSON.stringify(game.s));
    state.lv='5';
    state.xp='18000';
    state.party[index].max=0;
    const restored=await resume(state,slot);
    assert.equal(restored.s.lv,5);
    assert.equal(restored.s.xp,18001);
    restored.xp(1);
    assert.deepEqual(Array.from(restored.s.party,m=>m.max),limits);
  }
});

test('A text level cannot override conflicting or insufficient health evidence',async()=>{
  const {game}=await bootPlay();
  game.xp(18001-game.s.xp);
  for(const [lv,broken] of [['9',[1]],['5',[1,2]]]){
    const state=JSON.parse(JSON.stringify(game.s));
    state.lv=lv;
    state.xp='18000';
    for(const index of broken)state.party[index].max=0;
    const restored=await resume(state);
    assert.equal(restored.s.lv,4);
    assert.equal(restored.s.xp,18000);
  }
});

test('Earned XP and three intact brothers prevent a duplicate level award after two loads',async()=>{
  const {game}=await bootPlay();
  game.xp(18001-game.s.xp);
  const limits=Array.from(game.s.party,m=>m.max);
  for(const slot of [saveId,checkpoint])for(const index of [1,2,3,4]){
    const state=JSON.parse(JSON.stringify(game.s));
    state.lv=4;
    state.party[index].max=0;
    state.party[index].hp=1;
    const first=await resume(state,slot);
    const second=await resume(first.s);
    second.xp(1);
    assert.equal(second.s.lv,5);
    assert.equal(second.s.party[index].hp,1);
    assert.deepEqual(Array.from(second.s.party,m=>m.max),limits);
  }
});

for(const slot of [saveId,checkpoint])for(const missingCap of [false,true]){
  test('Outer whitespace preserves the next level award, '+slot+', missing cap='+missingCap,async()=>{
    const {game}=await bootPlay();
    game.xp(18000-game.s.xp);
    const state=JSON.parse(JSON.stringify(game.s));
    state.lv=' 4 ';
    state.xp=' 18000\t';
    if(missingCap)delete state.party[2].max;
    const restored=await resume(state,slot);
    assert.equal(restored.s.lv,4);
    assert.equal(restored.s.xp,18000);
    assert.equal(restored.s.party[2].max,game.s.party[2].max);
    restored.xp(1);
    game.xp(1);
    assert.equal(restored.s.lv,5);
    for(const [i,member] of game.s.party.entries())assert.equal(restored.s.party[i].max,member.max);
  });
}
