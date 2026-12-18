'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const {timing}=require('./Maul');
const book=require('../campaign/maps/campaign-levels.json');
function duel(alerted=true){
  const g=new Expedition(book,null,()=>.91);g.mobs=[];g.spawn(0,['orc'],false);g.s.scout=0;
  const m=g.mobs[0];Object.assign(m,{x:g.p.x,y:g.p.y-1.8,sx:g.p.x,sy:g.p.y-1.8,cd:100,hp:100,max:100});
  if(alerted)g.alert(0);
  let hits=0;g.blow=(i,foe)=>{assert.equal(i,0);hits++;foe.hp-=6;g.fx.hit=6;return 6;};
  return {g,m,hits:()=>hits};
}
for(const hz of [30,60,90,144]){
  const {g,m,hits}=duel();g.strike();assert.equal(hits(),0);assert.equal(g.fx.swing,undefined);
  const frames=Math.ceil(timing.contact*hz-1e-8);
  for(let i=0;i<frames-1;i++){g.tick(1/hz);assert.equal(hits(),0);}
  g.tick(1/hz);assert.equal(hits(),1);assert.equal(g.fx.swing,true);assert.equal(g.fx.hit,6);
  for(let i=0;i<hz;i++)g.tick(1/hz);
  assert.equal(hits(),1);assert.equal(m.hp,94);assert.equal(g.pendingStrike,null);
}
for(const outcome of ['range','cover','side','dead-target','removed','death','won','reload','world','stun']){
  const {g,m,hits}=duel();g.strike();
  if(outcome==='range')m.y=g.p.y-4;
  if(outcome==='cover')g.world.clear=()=>false;
  if(outcome==='side'){m.x=g.p.x+1.8;m.y=g.p.y;}
  if(outcome==='dead-target')m.hp=0;
  if(outcome==='removed')g.mobs=[];
  if(outcome==='death')g.s.dead=true;
  if(outcome==='won')g.s.won=true;
  if(outcome==='reload')g.reload();
  if(outcome==='world')g.world={...g.world};
  if(outcome==='stun')g.timers.stun=1;
  g.tick(timing.contact);assert.equal(hits(),0,outcome+' should cancel impact');assert.equal(g.pendingStrike,null);
}
{
  const {g,hits}=duel();g.strike();
  const saved=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.91);
  assert.equal(saved.pendingStrike,null);assert.equal(saved.timers.swing,0);
  saved.tick(.3);assert.equal(hits(),0,'Loading must not replay an in-flight strike');
}
for(const bonus of ['riposte','ambush','crown']){
  const {g,m,hits}=duel(bonus!=='ambush');
  if(bonus==='riposte')m.stagger=1;
  if(bonus==='ambush')g.sneak=true;
  if(bonus==='crown')g.s.flags.crownChoice='wear';
  const focus=g.s.focus;g.strike();g.meleeStep(timing.contact);
  assert.equal(hits(),1);assert.equal(m.hp,bonus==='crown'?92:88);
  assert.equal(g.s.focus,Math.min(3,focus+1));
  if(bonus==='riposte')assert.equal(m.stagger,0);
}
for(const [turn,expected] of [[Math.PI,0],[.15,1]]){
  const {g,m,hits}=duel();g.strike();g.p.yaw=turn;
  const other=g.monster('orc');Object.assign(other,{x:g.p.x,y:g.p.y+1.8,hp:100,size:1.95});g.mobs.push(other);
  g.meleeStep(timing.contact);
  assert.equal(hits(),expected,'Contact requires continued view alignment');
  assert.equal(other.hp,100,'Turning must not retarget the pending attack');
  assert.equal(m.hp,100-6*expected);
}
for(const [pitch,expected] of [[1.05,0],[.05,1]]){
  const {g,hits}=duel();g.strike();g.p.pitch=pitch;
  g.meleeStep(timing.contact);assert.equal(hits(),expected,'Contact requires vertical view alignment');
}
for(const hz of [30,60,90]){
  const {g,hits}=duel();g.receive=()=>{};g.recoil=()=>{};
  for(let i=0;i<hz*2.2;i++)g.tick(1/hz,{attack:true});
  assert.equal(hits(),4,'Held attack cadence changed at '+hz+'Hz');
}
console.log('Maul delayed contact, single impact, committed aim, range/cover, bonuses, cancellation, saves and repeat passed');

for(const hz of [30,50,60,90,120,144,240]){
  const {g,hits}=duel();
  g.receive=()=>{};g.recoil=()=>{};
  g.strike();
  const deadline=3*timing.duration+timing.contact;
  const frames=Math.ceil(deadline*hz-1e-8);
  for(let i=0;i<frames-1;i++)g.tick(1/hz,{attack:true});
  assert.equal(hits(),3,'Fourth hit landed early at '+hz+' Hz');
  g.tick(1/hz,{attack:true});
  assert.equal(hits(),4,'Fourth hit missed its deadline at '+hz+' Hz');
  assert(Math.abs(g.timers.swing-(4*timing.duration-frames/hz))<1e-8,'Recovery drift at '+hz+' Hz');
}

// The last stamina fraction can arrive just after the maul is raised.
for(const hz of [30,50,60,90,120,144,240])for(const vigor of [0,3]){
  const {g,hits}=duel();
  g.receive=()=>{};g.recoil=()=>{};
  g.s.talents.vigor=vigor;
  g.p.stamina=8.5;
  g.timers.regen=.009;
  g.timers.swing=.011;
  const ready=.009+.5/(20+4*vigor);
  const deadline=ready+timing.contact;
  const frames=Math.ceil(deadline*hz-1e-8);
  for(let i=0;i<frames-1;i++)g.tick(1/hz,{attack:true});
  assert.equal(hits(),0,'Recovered strike landed early at '+hz+' Hz');
  g.tick(1/hz,{attack:true});
  assert.equal(hits(),1,'Recovered strike landed late at '+hz+' Hz');
  assert(Math.abs(g.timers.swing-(ready+timing.duration-frames/hz))<1e-8,'Recovery drift at '+hz+' Hz');
  assert.equal(g.p.stamina,0);
}
