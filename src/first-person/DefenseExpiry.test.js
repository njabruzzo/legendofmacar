'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

// A stationary dodge (e.g. against a wall) isolates protection from movement.
// Both defenses expire inside one tick. Exact ties belong to the attacker.
function fight(frames,bolt,wind){
  const g=new Expedition(book,null,()=>.99);
  g.s.scout=0;g.mobs=[];
  const {x,y}=g.p,hp=g.s.party[0].hp;
  g.spawn(0,['goblin'],false);g.alert(0);
  Object.assign(g.mobs[0],{x,y:y-1.4,attack:'Sweep',wind,aim:Math.PI});
  g.shots=[{x,y:y-.52-5.5*bolt,z:1,vx:0,vy:5.5,life:1,
    owner:{key:'shaman',name:'Shaman',damage:'1d8'}}];
  g.timers.evade=.005;g.timers.shield=.012;
  const outcomes=[],receive=g.receive.bind(g);
  g.receive=(...args)=>{
    const outcome=receive(...args);
    outcomes.push([args[1]?'bolt':'sweep',outcome]);
    return outcome;
  };
  for(const dt of frames)g.tick(dt);
  assert.equal(g.timers.evade,0);
  assert.equal(g.timers.shield,0);
  return {outcomes,lost:hp-g.s.party[0].hp};
}
for(const [early,late,first,last] of [[.003,.005,'dodge','ward'],[.009,.012,'ward','hit'],[.003,.015,'dodge','hit']]){
  for(const boltFirst of [true,false]){
    const times=boltFirst?[early,late]:[late,early];
    const whole=fight([.02],...times);
    const split=fight([.004,.006,.01],...times);
    assert.deepEqual(whole,split,'Protection at impact must not depend on frame length');
    assert.deepEqual(whole.outcomes,[[boltFirst?'bolt':'sweep',first],[boltFirst?'sweep':'bolt',last]]);
    assert.equal(whole.lost>0,last==='hit');
  }
}
console.log('Sweep and bolt hits respect dodge and ward expiry at contact.');
