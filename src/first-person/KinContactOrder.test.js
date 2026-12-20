'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function duel(hz,ally,{lead=.01,hp=1,heal=false,riposte=false}={}){
  const g=new Expedition(book,null,()=>.95);
  g.mobs=[];g.spawn(0,['goblin'],false);
  g.s.scout=ally;g.s.party[ally].up=true;g.s.party[0].hp=heal?4:1;
  const m=g.mobs[0];
  Object.assign(m,{x:g.p.x,y:g.p.y-1.8,sx:g.p.x,sy:g.p.y-1.8,hp,max:hp,yaw:Math.PI});
  g.alert(0);
  // Use the normal attack selection, damage rolls, cleanup and formation.
  // Stagger the sweep by another 20 ms for the riposte scenario.
  m.cd=riposte ? .205 : .185;
  const fight=g.s.combat;
  fight.kin=[0,0,0,0,0];
  fight.kin[ally]=.765-lead-[0,.53,.72,.65,.72][ally];
  if(!heal)fight.prayer=10;
  for(let i=0;i<50;i++)g.tick(.005);
  const a=g.company[0];
  assert.equal(a.enemy,m);
  assert.equal(a.restore,heal);
  assert(Math.abs(m.wind-(riposte ? .535 : .515))<1e-9);
  assert(Math.abs(a.wind-(.515-lead))<1e-9);
  if(riposte){
    // Orbo hits at 5 ms, the maul at 15 ms and the sweep at 35 ms.
    for(let i=0;i<63;i++)g.tick(.005);
    g.strike();
    for(let i=0;i<37;i++)g.tick(.005);
    assert(Math.abs(a.wind-.005)<1e-9);
    assert(Math.abs(g.pendingStrike.remaining-.015)<1e-9);
    assert(Math.abs(m.wind-.035)<1e-9);
  }
  for(let i=0;i<hz*.6;i++){
    g.tick(Math.min(1/hz,.6-i/hz));
    if(!g.s.combat&&g.fx.kin){
      assert.equal(g.fx.kin.actor.recovery,.46,'Present the full finishing pose before recovery');
      break;
    }
  }
  return {macar:g.s.party[0].hp,foe:m.hp,stagger:m.stagger,outcome:m.outcome,prayer:fight.prayer};
}

for(const hz of [50,60,90,120,144,240]){
  for(const ally of [1,2,3,4]){
    const tag='ally '+ally+' at '+hz+' Hz';
    const first=duel(hz,ally);
    assert.equal(first.macar,1,'Earlier lethal blow prevents sweep, '+tag);
    assert(first.foe<=0,tag);
    const tie=duel(hz,ally,{lead:0});
    assert.equal(tie.macar,0,'Enemy wins ties, '+tag);
    assert.equal(tie.foe,1,tag);
    const hit=duel(hz,ally,{hp:50});
    assert(hit.foe>0&&hit.foe<50,'Earlier nonlethal blow connects, '+tag);
    assert.equal(hit.macar,ally===3?1:0,'Only Orbo interrupts, '+tag);
    assert.equal(hit.outcome,ally===3?'interrupted':'hit',tag);
  }
  const counter=duel(hz,3,{hp:100,riposte:true});
  assert.equal(counter.foe,47,'Earlier bash enables double maul damage at '+hz+' Hz');
  assert.equal(counter.stagger,0,'Riposte spends the stagger');
  const prayer=duel(hz,4,{heal:true});
  assert.equal(prayer.foe,1,'Prayer does not attack');
  assert.equal(prayer.outcome,'hit','Prayer does not interrupt');
  assert.equal(prayer.macar,3,'Earlier prayer saves Macar before a five-point sweep at '+hz+' Hz');
  assert(prayer.prayer>11,'Talpor completed prayer');
  const tie=duel(hz,4,{heal:true,lead:0});
  assert.equal(tie.macar,0,'Enemy wins a tie with prayer at '+hz+' Hz');
  assert(!tie.prayer,'A tie cannot heal a fallen Macar');
}
console.log('Companion impacts, ties, nonlethal hits, shield bash, riposte and prayer at six rates passed');
