'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';
const click=(h,cmd)=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});

for(const manual of [false,true]){
  test('No fabricated retry for a fallen '+(manual?'checkpoint':'primary')+' without history',async()=>{
    const {game}=await boot();
    game.s.days=12;
    game.s.dead=true;
    game.s.party[0].hp=0;
    const data=new Map([[manual?id+'.checkpoint':id,JSON.stringify(game.s)]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    if(manual){
      const active=await boot();
      data.set(id,JSON.stringify(active.game.s));
      data.set(id+'.safe',JSON.stringify(active.game.s));
    }
    let h=await boot({localStorage});
    if(manual){
      click(h,'menu');click(h,'load');click(h,'restore');
      // Let the simulation process defeat on builds with deferred end screens.
      h.frame();h.frame();
    }
    for(let i=0;i<2;i++){
      assert.equal(h.elements.modal.className,'dead');
      assert.doesNotMatch(h.elements.modal.innerHTML,/data-cmd="retry"/);
      assert.match(h.elements.modal.innerHTML,/No pre-fight save/);
      click(h,'retry');
      assert.equal(h.game.s.days,12);
      h.listeners.pagehide({});
      h=await boot({localStorage});
    }
  });
}

test('A living legacy fight without a backup retries its own saved state',async()=>{
  const {game}=await boot();
  game.s.days=16;
  game.s.combat={round:3};
  const data=new Map([[id,JSON.stringify(game.s)]]);
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const h=await boot({localStorage});
  h.game.s.dead=true;
  h.game.s.party[0].hp=0;
  h.listeners.pagehide({});
  const fallen=await boot({localStorage});
  assert.match(fallen.elements.modal.innerHTML,/Retry checkpoint/);
  click(fallen,'retry');
  assert.equal(fallen.game.s.days,16);
  assert.equal(fallen.game.s.combat.round,3);
  assert(!fallen.game.s.dead);
});

for(const manual of [false,true]){
  test('A living poisoned '+(manual?'checkpoint':'primary')+' without history survives defeat and reload',async()=>{
    const {game}=await boot();
    game.s.days=16;
    game.s.party[0].hp=2;
    game.s.poisonSeconds=1;
    const data=new Map([[manual?id+'.checkpoint':id,JSON.stringify(game.s)]]);
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const h=await boot({localStorage});
    h.frame(50);
    for(let i=1;i<=11;i++)h.frame(50+i*100);
    assert(h.game.s.dead);
    h.listeners.pagehide({});
    const fallen=await boot({localStorage});
    assert.match(fallen.elements.modal.innerHTML,/Retry checkpoint/);
    click(fallen,'retry');
    assert.equal(fallen.game.s.days,16);
    assert.equal(fallen.game.s.party[0].hp,2);
    assert.equal(fallen.game.timers.poison,1);
    assert(!data.has(id+'.safe'));
  });
}

for(const rations of [0,1])test('Retry offers camp before an immediate fatal dose without spending supplies, rations='+rations,async()=>{
  const {game}=await boot();
  game.s.days=16;
  game.s.party[0].hp=2;
  game.s.poisonSeconds=.001;
  game.s.bag.rations=rations;
  const data=new Map([[id,JSON.stringify(game.s)]]);
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const h=await boot({localStorage});
  h.frame();h.frame();
  assert(h.game.s.dead);
  click(h,'retry');
  h.frame();h.frame();
  assert.equal(h.elements.modal.className,'camp');
  assert.equal(h.game.s.days,16);
  assert.equal(h.game.s.bag.rations,rations);
  assert.equal(h.game.timers.poison,.001);
  click(h,'rest');
  h.listeners.pagehide({});
  const resumed=await boot({localStorage});
  assert.equal(resumed.game.s.days,17);
  assert.equal(resumed.game.s.bag.rations,0);
  assert.equal(resumed.game.timers.poison,0);
  assert(!resumed.game.s.dead);
});
