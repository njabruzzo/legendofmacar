'use strict';
const assert=require('node:assert/strict');
global.Chambers=require('./Chambers');
const {Expedition}=require('./Underworld');

// Two bolts reach Macar in one tick. The first can spend his last guard
// stamina or kill him, so launch order must not decide who lands the hit.
function bolt(owner,seconds,firstStep){
  return {owner,x:-(.52+5.5*seconds),y:0,z:1,vx:5.5,vy:0,life:1,firstStep};
}
function volley(shots,lethal=false){
  const hits=[];
  const g={s:{},p:{x:0,y:0},eyeZ:1.46,shots,
    world:{free:()=>true,clear:()=>true},
    receive(owner){hits.push(owner);if(lethal)this.s.dead=true;}};
  Expedition.prototype.projectiles.call(g,.04);
  return hits;
}
assert.deepEqual(volley([bolt('late',.03),bolt('early',.01)]),['early','late']);
assert.deepEqual(volley([bolt('late',.03),bolt('early',.01)],true),['early']);
// Released at 30 ms, the new bolt lands at 35 ms despite a 5 ms flight.
assert.deepEqual(volley([bolt('new',.005,.01),bolt('airborne',.02)]),['airborne','new']);
assert.deepEqual(volley([bolt('one',.01),bolt('two',.01)]),['one','two']);
for(const state of ['dead','won']){
  const later=bolt('later',.02,.03),miss=bolt('miss',.2),expiring=bolt('expires',.4);
  expiring.life=.01;
  const survivors=[later,miss,expiring],before=survivors.map(b=>({...b})),hits=[];
  const g={s:{},p:{x:0,y:0},eyeZ:1.46,shots:[later,miss,bolt('terminal',.005),expiring,bolt('first',0)],
    world:{free:()=>true,clear:()=>true},
    receive(owner){hits.push(owner);if(owner==='terminal')this.s[state]=true;}};
  Expedition.prototype.projectiles.call(g,.04);
  assert.deepEqual(hits,['first','terminal']);
  assert.deepEqual(g.shots,before,'Terminal impact freezes later hits, misses and expiry in original order');
  survivors.forEach((shot,i)=>assert.equal(g.shots[i],shot));
}
console.log('Volley impacts follow contact time, including release delays and lethal hits.');
