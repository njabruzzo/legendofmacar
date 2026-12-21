'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const hz of [50,60,90,120,144,240])for(const [tie,pair] of [[false,false],[true,false],[false,true]]){
  test((tie?'Orbo wins a tie with Talpor':'Talpor hits before Orbo')+(pair?' on separate targets':'')+' at '+hz+' Hz',()=>{
    const g=new Expedition(book,null,()=>.95);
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

    // Spirit fire lands at 5 ms (15 ms for a tie), bash at 15 ms, sweep at 75 ms.
    for(const ally of [3,4]){
      const a=g.company.find(actor=>actor.ally===ally);
      assert.ok(a.enemy===(pair&&ally===4?other:m));
      assert.ok(Math.abs(a.wind-(ally===4&&!tie ? .005 : .015))<1e-9);
    }
    assert.ok(Math.abs(m.wind-.075)<1e-9);
    // First companion crits, second misses. Only a successful bash stops the sweep.
    let rolls=0;
    g.rng=()=>++rolls===4?0:.95;
    const expected=g.s.party[0].hp-(tie?0:6);
    for(let t=0;t<.1-1e-9;t+=1/hz)g.tick(Math.min(1/hz,.1-t));
    assert.equal(m.hp,pair?100:87);
    if(other)assert.equal(other.hp,87);
    assert.equal(g.s.party[0].hp,expected);
    assert.equal(m.outcome,tie?'interrupted':'hit');
    const loaded=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.95);
    assert.equal(loaded.s.party[0].hp,expected);
  });
}

for(const hz of [50,60,90,120,144,240])for(const maul of [false,true]){
  test('Spirit fire shares rolls with a different '+(maul?'maul target':'attacker')+' at '+hz+' Hz',()=>{
    const g=new Expedition(book,null,()=>.95);
    g.mobs=[];g.spawn(0,['goblin','goblin'],false);
    g.s.scout=4;g.s.party[4].up=true;
    const [front,side]=g.mobs;
    for(const [i,foe] of g.mobs.entries()){
      const x=g.p.x+i*1.7,y=g.p.y-1.8;
      Object.assign(foe,{x,y,sx:x,sy:y,hp:100,max:100,yaw:Math.PI});
    }
    g.alert(0);
    front.cd=maul?5:.185;side.cd=5;
    g.s.combat.kin=[0,10,10,10,.035];g.locked=side;
    for(let i=0;i<113;i++)g.tick(.005);
    g.locked=null;g.p.yaw=0;
    if(maul){
      g.strike();
      assert.equal(g.pendingStrike.target,front);
    }
    for(let i=0;i<37;i++)g.tick(.005);
    const a=g.company[0];
    assert.equal(a.enemy,side);
    assert(Math.abs(a.wind-.005)<1e-9);
    assert(Math.abs((maul?g.pendingStrike.remaining:front.wind)-.015)<1e-9);
    // Spirit fire misses at 5 ms. The sweep or maul hits at 15 ms.
    let rolls=0;
    g.rng=()=>++rolls===1?0:.95;
    const hp=g.s.party[0].hp;
    for(let t=0;t<.1-1e-9;t+=1/hz)g.tick(Math.min(1/hz,.1-t));
    assert.equal(side.hp,100);
    assert.equal(front.hp,maul?80:100);
    assert.equal(g.s.party[0].hp,maul?hp:hp-6);
  });
}

for(const forward of [0,1,-1])test('A shaman bolt wins a tie with Fendur across frame splits, forward='+forward,()=>{
  for(const dt of [.02,.01,.005,.002,.001])for(const offset of [-1e-6,0,1e-6]){
    const g=new Expedition(book,null,()=>.95);
    g.mobs=[];g.spawn(0,['goblinShaman','goblin'],false);
    g.s.scout=2;g.s.party[2].up=true;
    const [caster,side]=g.mobs,{x,y}=g.p;
    Object.assign(caster,{x,y:y-4,aim:Math.PI});
    Object.assign(side,{x:x+1.7,y:y-1.8,hp:100,max:100});
    g.alert(0);caster.cd=side.cd=5;
    g.s.combat.kin=[0,0,0,0,0];g.locked=side;
    g.tick(.005);g.locked=null;g.p.yaw=0;
    const a=g.company[0];
    assert.equal(a.enemy,side);
    a.wind=.01;
    g.launch(caster);
    Object.assign(g.shots[0],{x,y:y-.52-(5.5+3.62*forward)*(.01+offset),vx:0,vy:5.5});
    // The first roll misses. The enemy hits only when the bolt arrives later.
    let rolls=0;
    g.rng=()=>++rolls===1?0:.95;
    const hp=g.s.party[0].hp;
    for(let n=0;n<Math.round(.02/dt);n++)g.tick(dt,{forward});
    assert.equal(g.shots.length,0);
    assert.equal(side.hp,offset>0?100:87);
    assert.equal(g.s.party[0].hp,hp-(offset>0?7:0));
  }
});
