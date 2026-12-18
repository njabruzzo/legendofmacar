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


 // The eight-sector arrow is a display quantization, not the actual guard arc.
 // A spell approaching near the edge of the guard is still defendable.
for(const offset of [0,1.25,1.36,1.38,Math.PI/2,Math.PI,-1.25,-1.38]){
  const g=fixture(false);
  const b=g.shots[0];
  b.x=Math.sin(offset);b.y=-Math.cos(offset);
  b.vx=-5.5*b.x;b.vy=-5.5*b.y;
  const cue=g.incoming(),guardable=Math.abs(offset)<1.37;
  assert.equal(cue.guardable,guardable,'Warning uses exact guard arc '+offset);
  assert.equal(g.defenseHint(cue),guardable?'Block or dodge':'Dodge');
  g.timers.parry=.5;
  assert.equal(g.defenseHint(cue),guardable?'Parry':'Dodge');
  g.timers.parry=0;g.p.stamina=15;
  assert.equal(g.defenseHint(cue),guardable?'Block':'Step clear');
  g.p.stamina=5;
  assert.equal(g.defenseHint(cue),'Step clear');
  g.p.stamina=100;g.projectiles(.2);
  assert.equal(!!g.fx.block,guardable,'Hint matches actual guard '+offset);
}
for(const offset of [0,1.25,1.38,-1.25]){
  const g=fixture(false);
  g.shots=[];
  const m={x:Math.sin(offset),y:-Math.cos(offset),wind:.1,duration:.58,hp:10,attack:'Sweep',size:1.8};
  m.aim=Math.atan2(-m.x,m.y);g.mobs=[m];
  const cue=g.incoming(),guardable=Math.abs(offset)<1.37;
  assert.equal(cue.guardable,guardable);
  assert.equal(g.defenseHint(cue),guardable?'Block':'Dodge');
}
