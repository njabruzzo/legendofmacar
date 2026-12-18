'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

// Resolve an actual windup. Stepping out and failing the attack roll both
// carry through empty space. A last-frame dodge stays inside the swing.
for(const hz of [30,60,120])for(const key of ['orc','goblin','wolf']){
  for(const action of ['step','roll','dodge','hit','block','parry','ward']){
    const g=new Expedition(book,null,()=>.99),dt=1/hz;
    g.mobs=[];g.s.scout=0;g.spawn(0,[key],false);g.alert(0);
    const [m]=g.mobs,{x,y}=g.p;
    Object.assign(m,{x,sx:x,y:y-1.5,sy:y-1.5,yaw:Math.PI,cd:0});
    g.tick(dt);
    assert(m.wind>0);
    const hp=g.s.party[0].hp;
    if(action==='roll')g.rng=()=>0;
    if(action==='ward'){
      g.s.party[3].up=true;g.s.focus=1;g.command('power',3);
    }
    let untilImpact;
    while(m.wind){
      untilImpact=m.wind;
      if(action==='dodge'&&m.wind<=dt){
        assert(g.incoming());
        g.command('dodge',{side:0,forward:0});
      }
      g.tick(dt,{forward:action==='step'?-1:0,block:action==='block'||action==='parry'&&m.wind<.13});
    }
    const expected=action==='step'||action==='roll'?'miss':action,air=expected==='miss'||expected==='dodge';
    const label=key+' '+action+' at '+hz+' Hz';
    assert.equal(m.outcome,expected,label);
    assert.equal(g.fx.impact,air?undefined:m,label+' impact');
    assert.equal(!!g.fx.miss,air,label+' whoosh');
    assert.equal(!!g.fx.block,['parry','ward','block'].includes(action),label+' guard');
    if(air)assert.equal(g.s.party[0].hp,hp);
    assert.equal(m.hits,1);
    // Moving frames advance recovery for the portion after contact.
    const tail=action==='step'||action==='dodge'?dt-untilImpact:0;
    assert(Math.abs(m.recovery-(.46-tail))<1e-9,label+' recovery at contact');
    g.tick(dt);
    assert(!g.fx.impact&&!g.fx.miss&&!g.fx.block&&m.recovery>0,label+' recovery');
  }
}
console.log('Melee cues distinguish empty swings from contact and guard through recovery.');
