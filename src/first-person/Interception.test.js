'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const {kin}=globalThis.Chambers;
const book=require('../campaign/maps/campaign-levels.json');
function encounter(){
  const g=new Expedition(book,null,()=>.79);
  for(const p of g.s.party)p.up=true;
  g.floor.looted.push(1,2,3,4);g.refresh();g.s.scout=1;g.rally();
  g.mobs=[];g.spawn(0,['spider'],false);g.s.combat={round:0};
  const m=g.mobs[0];Object.assign(m,{x:g.p.x,y:g.p.y-1.4,mode:'chase',wind:.001,duration:.52,
    attack:'Pounce',aim:Math.PI,yaw:Math.PI,cd:1});
  // Critical contact, fixed damage and failed poison save. Interception
  // probability still goes through the production receive() random branch.
  let d20=0;g.roll=sides=>sides===20?(d20++===0?20:1):1;
  g.rng=()=>.1;g.dice=()=>6;
  return {g,m};
}
function contact(g,m,ranged){
  if(ranged){
    g.shots=[{x:g.p.x,y:g.p.y-.4,z:1,vx:0,vy:5,life:1,owner:m}];
    g.projectiles(.02);assert.equal(g.shots.length,0);
  }else{g.think(m,.02);assert.equal(m.outcome,'hit');assert.equal(m.hits,1);}
}
for(const ranged of [false,true]){
  for(const scenario of ['walk-alone','no-actors','deployed','guide','rising','down','unrecruited','stale-walk-alone','probability-miss']){
    const {g,m}=encounter();
    if(scenario==='walk-alone')g.command('scout',0);
    if(scenario==='no-actors')g.company=[];
    if(scenario==='stale-walk-alone')g.s.scout=0;
    if(scenario==='guide')g.company=[{art:kin[1].key,x:g.p.x,y:g.p.y}];
    if(scenario==='rising'){
      g.company=g.company.filter(a=>a.art===kin[1].key);
      assert.equal(g.company.length,1);
      g.revivals=[{origin:1,art:kin[1].key}];
    }
    if(scenario==='down'){g.company=g.company.filter(a=>a.ally===1);g.s.party[1].hp=0;}
    if(scenario==='unrecruited'){g.company=g.company.filter(a=>a.ally===1);g.s.party[1].up=false;}
    if(scenario==='probability-miss')g.rng=()=>.5;
    const before=g.s.party.map(p=>p.hp);
    contact(g,m,ranged);
    const victim=scenario==='deployed'||scenario==='guide'?1:0;
    g.s.party.forEach((p,i)=>assert.equal(p.hp,before[i]-(i===victim?6+Number(ranged):0),scenario+' victim '+i));
    assert.equal(g.timers.poison,victim===0?4:0,scenario+' must poison only the bitten player');
  }
}
// All four deployed living spirits remain eligible with the original 38%
// interception branch and uniform choice; down/absent ones are excluded.
for(let index=1;index<=4;index++){
  const {g,m}=encounter();let d20=0;
  g.roll=sides=>sides===20?(d20++===0?20:1):index;
  const before=g.s.party.map(p=>p.hp);contact(g,m,false);
  g.s.party.forEach((p,i)=>assert.equal(p.hp,before[i]-(i===index?6:0)));
  assert.equal(g.timers.poison,0);
}
console.log('Actual melee/projectile contacts exclude absent spirits, retain deployed interception and poison only the bitten player');
