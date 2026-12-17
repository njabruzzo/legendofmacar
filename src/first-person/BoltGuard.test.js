'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');

// Isolate projectile travel and defense; no random damage or campaign setup.
function fixture(rear,parry=0){
  const g=Object.create(Expedition.prototype);
  g.p={x:0,y:0,yaw:0,stamina:100};
  g.s={n:1,focus:0,dead:false,won:false};
  g.guarding=true;g.timers={parry};g.fx={};
  g.world={clear:()=>true,free:()=>true};
  g.mobs=[];g.rng=()=>.9;g.roll=()=>1;g.note=()=>{};g.ac=()=>16;
  // The caster has moved to the opposite side and started a melee slam.
  const owner={x:0,y:rear?-4:4,attack:'Slam',key:'shaman',name:'Shaman'};
  g.shots=[{x:0,y:rear?1:-1,z:1,vx:0,vy:rear?-5.5:5.5,life:1,owner}];
  return g;
}
for(const rear of [false,true])for(const parry of [0,.5]){
  const g=fixture(rear,parry);
  const cue=g.incoming();
  assert.equal(cue.sector,rear?4:0);
  assert.equal(cue.attack,'Cast');
  g.projectiles(.2);
  assert.equal(g.shots.length,0);
  assert.equal(!!g.fx.block,!rear,'Guard must face the bolt, not its caster');
  assert.equal(g.s.focus,rear?0:1);
  assert.equal(g.p.stamina,rear||parry?100:90,'A spell never inherits slam stamina cost');
  assert.equal(g.timers.stun,undefined);
}
// A bolt overlapping the player still has a meaningful incoming heading.
for(const rear of [false,true]){
  const g=fixture(rear);
  g.shots[0].y=0;
  assert.equal(g.incoming().sector,rear?4:0);
  g.projectiles(.01);
  assert.equal(!!g.fx.block,!rear);
}
console.log('Projectile approach, guard direction, parry and stamina cost passed');
