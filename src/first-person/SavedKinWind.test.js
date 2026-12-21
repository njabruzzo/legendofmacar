'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function prepare(tie,pair){
  const data=new Map();
  const localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
  const {game:g,listeners}=await boot({localStorage});
  g.rng=()=>.95;
  g.mobs=[];
  g.spawn(0,pair?['goblin','goblin']:['goblin'],false);
  g.s.scout=3;
  g.s.party[3].up=g.s.party[4].up=true;
  const [m,other]=g.mobs;
  for(const [i,foe] of g.mobs.entries()){
    const x=g.p.x+i*1.7,y=g.p.y-1.8;
    Object.assign(foe,{x,y,sx:x,sy:y,hp:100,max:100,yaw:Math.PI});
  }
  g.alert(0);
  m.cd=.245;
  if(other)other.cd=5;
  g.s.combat.kin=[0,10,10,.115,tie ? .045 : .035];
  g.s.combat.prayer=10;
  // Switch lock after Talpor commits, before Orbo chooses a target.
  for(let i=0;i<150;i++){
    if(pair)g.locked=i<14?other:m;
    g.tick(.005);
  }
  g.locked=null;

  listeners.pagehide({});
  return {g,localStorage,data};
}

for(const [tie,pair] of [[false,false],[true,false],[false,true]]){
  test('Pagehide preserves pending companion contacts, tie='+tie+', pair='+pair,async()=>{
    const {g,localStorage}=await prepare(tie,pair);
    const {game:h}=await boot({localStorage});
    assert.equal(h.s.scout,3);
    for(const ally of [3,4]){
      const before=g.company.find(a=>a.ally===ally);
      const after=h.company.find(a=>a.ally===ally);
      assert(before.wind>0);
      assert.equal(after.wind,before.wind);
      assert.equal(after.enemy,h.floor.foes[0][pair&&ally===4?1:0]);
    }
    for(const game of [g,h]){
      let rolls=0;
      game.rng=()=>++rolls===4?0:.95;
      for(let i=0;i<10;i++)game.tick(.01);
      assert.equal(game.floor.foes[0][pair?1:0].hp,87);
      assert.equal(game.floor.foes[0][0].outcome,tie?'interrupted':'hit');
    }
    assert.equal(h.s.party[0].hp,g.s.party[0].hp);
  });
}

for(const broken of ['duration','position','target','legacy']){
  test('A '+broken+' companion record cannot fabricate a pending strike',async()=>{
    const {localStorage,data}=await prepare(true,false);
    const id='legendofmacar.underworld.book1.v2',save=JSON.parse(data.get(id));
    const bash=save.combat.kinWind[3];
    if(broken==='duration')bash.wind=5;
    if(broken==='position')bash.x=1e10;
    if(broken==='target')bash.key='orc';
    if(broken==='legacy')delete save.combat.kinWind;
    data.set(id,JSON.stringify(save));
    const {game:h}=await boot({localStorage});
    assert.equal(h.s.scout,3);
    assert(!h.company.find(a=>a.ally===3).wind);
    if(broken!=='legacy')assert(h.company.find(a=>a.ally===4).wind>0);
    assert(!h.s.combat.kinWind);
  });
}

for(const ally of [1,2,4])test('Reload a committed action from companion '+ally,async()=>{
  const data=new Map();
  const localStorage={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)};
  const {game:g,listeners}=await boot({localStorage});
  g.mobs=[];
  g.spawn(0,['goblin','goblin'],false);
  g.s.scout=ally;
  g.s.party[ally].up=true;
  if(ally===4)g.s.party[0].hp=10;
  for(const [i,m] of g.mobs.entries()){
    const x=g.p.x+i*1.7,y=g.p.y-1.8;
    Object.assign(m,{x,y,sx:x,sy:y,hp:100,max:100,cd:5});
  }
  g.alert(0);
  g.s.combat.kin=[0,0,0,0,0];
  for(let i=0;i<40;i++)g.tick(.01);
  const actor=g.company.find(a=>a.ally===ally);
  assert(actor.wind>0);
  if(ally===4){
    assert(actor.restore);
    actor.enemy.hp=0;
    g.cleanup();
    assert(g.s.combat);
  }
  listeners.pagehide({});
  const {game:h}=await boot({localStorage});
  const restored=h.company.find(a=>a.ally===ally);
  assert.equal(restored.wind,actor.wind);
  for(const game of [g,h]){
    game.rng=()=>.95;
    for(let i=0;i<40;i++)game.tick(.01);
    if(ally===4)assert(game.s.party[0].hp>10);
    else assert(game.floor.foes[0].some(m=>m.hp<100));
  }
  assert.equal(h.s.party[0].hp,g.s.party[0].hp);
});

test('The prayer aura stays on Talpor without an enemy reference',()=>{
  const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
  const body=source.slice(source.indexOf('function soul('),source.indexOf('const figures=[]',source.indexOf('function soul(')));
  const soul=new Function('quiet',body+';return soul')(true);
  const draws=[];
  const actor={x:4,y:6,size:1.54,casting:true,wind:.36,duration:.72,restore:true,enemy:null};
  soul(actor,0,(...args)=>draws.push(args));
  assert(draws.some(([art,at,,width])=>art==='aura'&&at.x===4&&at.y===6&&width===.68));
});

for(const embedded of [false,true])test('Combat retry keeps pending companion actions, embedded='+embedded,async()=>{
  const {localStorage,data}=await prepare(false,true);
  const id='legendofmacar.underworld.book1.v2';
  const state=JSON.parse(data.get(id));
  delete state._retry;
  const pending=state.combat.kinWind;
  if(embedded){
    state._retry={kind:'checkpoint',state:JSON.parse(JSON.stringify(state))};
    delete state.combat.kinWind;
  }
  data.set(id,JSON.stringify(state));
  const h=await boot({localStorage});
  h.listeners.pagehide({});
  const retry=JSON.parse(data.get(id))._retry;
  assert.equal(retry.kind,'checkpoint');
  assert.deepEqual(retry.state.combat.kinWind,pending);
  assert(!retry.state._retry);
});

for(const dead of [false,true])test('Manual checkpoint validation preserves both pending attacks, dead='+dead,async()=>{
  const {localStorage,data}=await prepare(false,true);
  const id='legendofmacar.underworld.book1.v2';
  const checkpoint=data.get(id);
  data.set(id+'.checkpoint',checkpoint);
  data.delete(id);
  const h=await boot({localStorage});
  const click=cmd=>h.listeners.click({detail:1,target:{closest:()=>({dataset:{cmd}})}});
  if(dead){
    h.game.wound(0,999);
    h.frame();h.frame();
    assert.equal(h.elements.modal.className,'dead');
  }else{
    click('menu');click('load');
  }
  click('restore');
  h.frame(0);
  assert.equal(data.get(id+'.checkpoint'),checkpoint);
  const saved=JSON.parse(checkpoint).combat.kinWind;
  for(const ally of [3,4]){
    const actor=h.game.company.find(a=>a.ally===ally);
    assert.equal(actor.wind,saved[ally].wind);
    assert.equal(actor.enemy,h.game.floor.foes[0][saved[ally].slot]);
  }
});
