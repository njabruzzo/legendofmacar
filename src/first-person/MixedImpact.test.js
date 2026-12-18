'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

// Only enough stamina to block one attack. Which blow gets through must
// not depend on whether the two impacts share a simulation tick.
function play(ticks,bolt,wind,lethal=false){
  const g=new Expedition(book,null,()=>.65);
  g.mobs=[];g.s.scout=0;
  const {x,y}=g.p;
  g.p.stamina=15;g.walk(.01,{block:true});g.timers.parry=0;
  g.spawn(0,['goblin'],false);g.alert(0);
  const m=g.mobs[0];
  Object.assign(m,{x,y:y-1.4,attack:'Sweep',wind,aim:Math.PI});
  const owner={key:'shaman',name:'Shaman',damage:'1d8'};
  const later={x,y:y-1.8,z:1,vx:0,vy:5.5,life:1,owner};
  g.shots=[later,{...later,y:y-.52-5.5*bolt}];
  assert.equal(g.incoming().spell,bolt<wind);
  const hits=[],receive=g.receive.bind(g);
  g.receive=(...args)=>{
    const outcome=receive(...args);
    hits.push([args[1]?'bolt':'sweep',outcome]);
    if(lethal)g.wound(0,1000);
    return outcome;
  };
  for(const dt of ticks)g.tick(dt,{block:true});
  assert.equal(g.shots[0],later);
  assert.equal(g.shots.length,1);
  const elapsed=lethal?0:.02;
  assert.ok(Math.abs(later.y-(y-1.8+5.5*elapsed))<1e-9,'Later bolt advances exactly once or freezes');
  if(lethal)assert.equal(m.wind,wind,'An earlier fatal bolt prevents the swing');
  return {hits,hp:g.s.party[0].hp,stamina:g.p.stamina};
}
for(const [bolt,wind,first] of [[.005,.015,'bolt'],[.015,.005,'sweep'],[.015,.015,'sweep']]){
  const whole=play([.02],bolt,wind);
  assert.equal(whole.hits[0][0],first);
  assert.equal(whole.hits[0][1],'block');
  assert.equal(whole.hits[1][1],'hit');
  assert.deepEqual(whole,play([.01,.01],bolt,wind));
}
assert.deepEqual(play([.02],.005,.015,true).hits,[['bolt','block']]);
console.log('Mixed bolt and melee contacts spend guard in impact order.');

// A late-listed caster releases before an already winding melee foe.
for(const reverse of [false,true]){
  const g=new Expedition(book,null,()=>.65);
  g.mobs=[];g.s.scout=0;
  const {x,y}=g.p;
  g.spawn(0,['goblin','goblin'],false);g.alert(0);
  const [axe,mage]=g.mobs;
  Object.assign(axe,{x,y:y-1.4,attack:'Sweep',wind:.019,aim:Math.PI});
  Object.assign(mage,{x:x+.615,y,attack:'Cast',wind:.001,aim:-Math.PI/2,casting:true});
  if(reverse)g.mobs.reverse();
  const original=[...g.mobs],hits=[];
  g.receive=m=>{hits.push(m);return 'hit';};
  assert.equal(g.incoming().spell,true);
  g.tick(.02);
  assert.deepEqual(hits,[mage,axe]);
  assert.deepEqual(g.mobs,original,'Resolving simultaneous attacks must not reorder the saved roster');
}
