'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
function fresh(){
  const g=new Expedition(book,null,()=>0);g.mobs=[];g.s.party[0].hp=1;return g;
}
function frozen(g){
  assert(g.s.dead);assert.equal(g.s.party[0].hp,0);assert.equal(g.pendingStrike,null);
  assert(g.fx.hurt>0,'Lethal damage feedback must remain observable');
  const fx=g.fx,time=g.time;
  g.tick(.02,{attack:true,forward:1});
  assert.equal(g.fx,fx,'A terminal tick must not erase the death feedback');
  assert.equal(g.time,time);
}
{
  const g=fresh(),p={...g.p};g.timers.poison=.001;
  g.tick(.02,{forward:1,attack:true,turn:1});
  assert.deepEqual(g.p,p,'Poison death must stop movement, facing and attack spending');
  frozen(g);
}
{
  const g=fresh(),a=g.world.areas.find(a=>a.trap);
  assert(a);g.s.ix=a.ix;Object.assign(g.p,a.trap);g.timers.regen=1;
  const stamina=g.p.stamina;
  g.scoutStep=()=>assert.fail('No scout update after pressure-plate death');
  g.tick(.02,{forward:1,attack:true});
  assert(g.floor.traps[a.ix],'The real pressure plate must trigger');
  assert.equal(g.p.stamina,stamina,'No attack spending after the lethal movement event');
  frozen(g);
}
{
  const g=fresh();g.strike();assert(g.pendingStrike);
  const killer={id:1},later={id:2};g.mobs=[killer,later];
  g.think=m=>{assert.equal(m,killer,'No later enemy update after death');g.wound(0,2);g.message='Lethal enemy strike';};
  g.projectiles=()=>assert.fail('No projectile step after lethal enemy strike');
  g.tick(.02);
  assert.equal(g.message,'Lethal enemy strike');frozen(g);
}
{
  const g=fresh();g.strike();assert(g.pendingStrike);
  const owner={};
  const shot=()=>({x:g.p.x,y:g.p.y-.4,z:1,vx:0,vy:5,life:1,owner});
  const first=shot(),second=shot();g.shots=[first,second];
  const before={...second};let hits=0;
  g.receive=()=>{hits++;g.wound(0,2);return 'hit';};
  g.scoutStep=()=>assert.fail('No companion step after lethal projectile');
  g.tick(.02);
  assert.equal(hits,1,'Later projectiles must not resolve after death');
  assert.deepEqual(second,before,'Later projectiles must not move after death');
  assert.deepEqual(g.shots,[second]);frozen(g);
}
for(const state of ['dead','won']){
  const g=fresh();g.s[state]=true;const stamina=g.p.stamina,fx=g.fx;
  g.strike();g.strike(0);
  assert.equal(g.p.stamina,stamina);assert.equal(g.timers.swing,0);
  assert.equal(g.pendingStrike,null);assert.equal(g.fx,fx);
}
console.log('Terminal poison, traps, enemy attacks and projectiles stop subsequent actions without losing death feedback');
