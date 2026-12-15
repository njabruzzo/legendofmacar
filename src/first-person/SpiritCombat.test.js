'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
require('./Figures');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
function skirmish(art='orc',range=3.5){
  const g=new Expedition(book,null,()=>.79);
  for(const a of g.s.party)a.up=true;
  g.floor.looted.push(1,2,3,4);g.refresh();g.s.scout=1;g.rally();
  g.mobs=[];g.spawn(0,[art],false);
  const m=g.mobs[0];
  Object.assign(m,{x:g.p.x,y:g.p.y-range,hp:250,max:250,cd:0,mode:'chase',yaw:Math.PI});
  g.s.combat={round:0};
  return [g,m];
}
for(const hz of [30,60,90]){
  const [g,m]=skirmish();
  const attacks=new Set();
  for(let j=0;j<hz*7;j++){
    const prev=m.hp;
    g.tick(1/hz);
    for(const a of g.company)assert(g.world.free(a.x,a.y,.28));
    if(g.fx.kin){
      const {actor,amount}=g.fx.kin;
      assert.equal(actor.wind,0);
      assert(actor.recovery>0);
      assert(g.world.clear(actor,m));
      assert(amount>0&&m.hp<prev);
      attacks.add(actor.art);
    }
  }
  assert.equal(g.s.combat.round,0,'Macar never had to swing');
  assert.deepEqual([...attacks].sort(),['fendur','orbo','pordoom','talpor']);
  const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.79);
  assert.deepEqual(restored.s.combat.kin,g.s.combat.kin);
}
{
  const [g,m]=skirmish();
  g.s.party[0].hp=9;
  g.s.party[2].hp=0;
  g.scoutStep(.01);
  const before=m.hp;
  for(let j=0;j<180;j++){
    g.scoutStep(.02);g.kinStep(.02);
    assert(!g.company.some(a=>a.art==='fendur'));
  }
  assert(g.s.party[0].hp>9&&g.s.combat.prayer>0);
  assert(m.hp<before);
  g.command('scout',0);const hp=m.hp;
  for(let j=0;j<200;j++)g.kinStep(.02);
  assert.equal(m.hp,hp,'Walk alone suppresses companion attacks');
}
{
  const [g,m]=skirmish();
  g.scoutStep(.02);
  for(let j=0;j<40;j++){g.scoutStep(.02);g.kinStep(.02);}
  assert(g.company.some(a=>a.wind>0));
  const hp=m.hp;
  g.world.clear=()=>false;
  for(let j=0;j<100;j++)g.kinStep(.02);
  assert.equal(m.hp,hp,'No attack crosses cover');
}
for(const [key,kind] of [['orc','Slam'],['goblin','Sweep'],['spider','Pounce']]){
  const [g,m]=skirmish(key,1.4);
  g.think(m,.01);assert.equal(m.attack,kind);
  assert.equal(g.incoming().attack,kind);
  for(let i=0;i<12;i++)g.think(m,m.duration/13);
  assert.equal(m.hits,0);
  g.guarding=true;g.timers.parry=.18;
  g.think(m,m.duration/12);
  assert.equal(m.hits,1);assert(m.stagger>0);
  g.blow=(i,foe)=>{assert.equal(i,0);foe.hp-=6;return 6;};
  const hp=m.hp;g.strike();g.meleeStep(.20);
  assert.equal(hp-m.hp,12);assert.equal(m.stagger,0);
}
const poses=['Slam','Sweep','Cast'].map(attack=>{
  const actor={attack,wind:.22,duration:.84,phase:0};
  return MacarFigures.pose(actor,0,false).joints;
});
assert.notDeepEqual(poses[0],poses[1]);assert.notDeepEqual(poses[1],poses[2]);
console.log('Autonomous attacks, healing, cover, saved cooldowns, independent timing and parry counters passed.');
