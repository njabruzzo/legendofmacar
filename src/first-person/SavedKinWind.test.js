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
