'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

// A held parry expires 20 ms into this 40 ms frame. The HUD predicts
// a parry for the earlier hit, and a paid block for the later one.
function encounter(spell,contact){
  const g=new Expedition(book,null,()=>.91);
  g.mobs=[];g.s.scout=0;g.p.stamina=50;
  g.walk(.01,{block:true});
  g.timers.parry=.02;
  const {x,y}=g.p;
  if(spell){
    g.shots=[{x,y:y-.52-5.5*contact,z:1,vx:0,vy:5.5,life:1,owner:{name:'Shaman'}}];
  }else{
    g.spawn(0,['goblin'],false);g.alert(0);
    Object.assign(g.mobs[0],{x,y:y-1.4,attack:'Sweep',wind:contact,aim:Math.PI});
  }
  return g;
}
for(const spell of [false,true])for(const contact of [.01,.03]){
  for(const frames of [[.04],[.015,.025]]){
    const g=encounter(spell,contact),early=contact<g.timers.parry;
    assert.equal(g.defenseHint(g.incoming()),early?'Parry':spell?'Block or dodge':'Block');
    for(const dt of frames)g.tick(dt,{block:true});
    assert.equal(g.p.stamina,early?64:40,(spell?'Bolt':'Sweep')+' at '+contact+' s, frames '+frames);
    assert.equal(g.timers.parry,0,'Holding guard must not renew an expired parry');
  }
}
{
  const g=encounter(false,.02);
  assert.equal(g.defenseHint(g.incoming()),'Block');
  g.tick(.04,{block:true});
  assert.equal(g.mobs[0].outcome,'block','An impact at expiry is outside the parry window');
}
{
  const g=encounter(false,.01);
  g.tick(.04);
  assert.notEqual(g.mobs[0].outcome,'parry','Releasing guard cancels protection');
}
console.log('Held guard resolves parries at contact time for melee and spells.');
