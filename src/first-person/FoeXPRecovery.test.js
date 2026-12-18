'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

test('A damaged pack grants exactly one numeric reward on bait, a check or a kill',async()=>{
  const {game:g}=await boot();
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=3;
  Object.assign(g.p,{x:16,y:16,yaw:Math.PI/2});
  for(let i=0;i<300&&!g.approach();i++)g.tick(.02,{forward:1});
  assert.equal(g.approach().ix,12);
  const before=g.s.xp;
  for(const [action,bad] of [['bait','126'],['check',undefined],['kill',-1]]){
    const pack=g.floor.foes[12];
    pack[0].xp=bad;
    pack[1].xp=139; // Preserve a valid individual reward.
    const slot=action==='check'?id+'.checkpoint':id;
    const bytes=JSON.stringify(g.s);
    const data=new Map([[slot,bytes]]);
    const localStorage={getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)};
    const {game,listeners}=await boot({localStorage});
    game.rng=()=>.99;
    if(action==='kill'){
      for(const m of game.floor.foes[12])m.hp=0;
      game.cleanup();
    }else{
      listeners.click({target:{closest:()=>({dataset:{cmd:'approach'}})},detail:0});
      listeners.click({target:{closest:()=>({dataset:{cmd:action,arg:'12'}})},detail:0});
      if(slot!==id)assert.equal(data.get(slot),bytes);
      const reloaded=(await boot({localStorage})).game;
      reloaded.command('bait',12);
      assert.equal(reloaded.s.xp,before+265);
    }
    assert.equal(game.s.xp,before+265);
    assert.equal(game.s.lv,g.s.lv);
    assert.equal(game.s.bag.rations,g.s.bag.rations-(action==='bait'?1:0));
    assert.equal(game.s.bag.hide,g.s.bag.hide+(action==='kill'?2:0));
  }
});

test('Recover missing rewards using each floor’s own bestiary without respawning actors',async()=>{
  const {game:g}=await boot();
  const actors=game=>Array.from(game.mobs,m=>[m.key,m.xp,m.hp,m.x,m.y]).sort();
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    const gate=g.rooms.find(r=>r.action==='door');
    if(gate)g.spawn(gate.ix,[g.data.rubyGuardian.key],true);
    const expected=actors(g);
    for(const m of g.mobs)m.xp=null;
    const bytes=JSON.stringify(g.s);
    const {game}=await boot({localStorage:{getItem:k=>k===id?bytes:null,setItem(){}}});
    assert.deepEqual(actors(game),expected);
  }
});
