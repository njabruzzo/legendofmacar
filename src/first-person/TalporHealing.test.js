'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
// Isolate the actual committed attack/recovery step, with another enemy
// sustaining combat after Talpor's original aim target dies.
function play(restore,condition){
  const target={x:1,y:0,hp:10,mode:'chase',size:1};
  const other={x:2,y:0,hp:10,mode:'chase',size:1};
  const party=[{up:true,hp:10,max:40},...Array.from({length:4},()=>({up:true,hp:30,max:30}))];
  const actor={x:0,y:0,size:1.54,ally:4,enemy:target,wind:.01,restore};
  const combat={kin:[0,0,0,0,0]};
  const g={s:{party,combat,lv:3},world:{clear:()=>condition!=='cover',floorAt:()=>0},
    p:{x:0,y:0},company:[actor],mobs:[target,other],fx:{},time:1,
    heal(i,n){party[i].hp=Math.min(party[i].max,party[i].hp+n);},
    blow(i,m){m.hp-=3;return 3;},recoil(){},note(){}};
  g.suspended=Expedition.prototype.suspended;
  g.inGaze=Expedition.prototype.inGaze;
  if(condition==='levitating'){target.key='drowMatron';g.galleryStrike={remaining:1};}
  if(condition==='dead'){target.hp=0;g.mobs=[other];}
  if(condition==='far')target.x=20;
  if(condition==='missing'){actor.enemy=null;g.mobs=[other];}
  Expedition.prototype.kinStep.call(g,.02);
  return {hp:party[0].hp,prayer:combat.prayer||0,enemyHp:target.hp,cooldown:combat.kin[4],
    contact:actor.contact,healing:g.fx.kin?.restore};
}
for(const condition of ['live','dead','cover','far','missing','levitating']){
  const healed=play(true,condition);
  assert.equal(healed.hp,15,'Healing must complete independently of enemy: '+condition);
  assert.equal(healed.prayer,12);assert.equal(healed.cooldown,3.35);
  assert.deepEqual(healed.contact,{x:0,y:0,z:1.54*.52});
  assert.equal(healed.healing,true);
  const attack=play(false,condition);
  assert.equal(attack.hp,10);assert.equal(attack.prayer,0);
  if(condition==='live'){assert.equal(attack.enemyHp,7);assert.equal(attack.cooldown,3.35);}
  else{assert.equal(attack.enemyHp,condition==='dead'?0:10);assert.equal(attack.cooldown,.35);}
}
console.log('Talpor completes committed healing despite losing his original enemy; attacks still require targets.');
