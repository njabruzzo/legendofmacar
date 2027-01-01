'use strict';
// Holdout challenge based on ChapelDuel.test.js. Both alternators see windup
// onset and a counter opening but never read which attack was selected.
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function trial(seed,step,policy){
  let state=seed;
  const pattern=policy==='blockFirst'?'BD':policy==='dodgeFirst'?'DB':policy;
  const g=new Expedition(book,null,()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296));
  const foe=g.mobs.find(m=>m.key==='fangedSkeleton');
  g.s.ix=foe.ix;
  Object.assign(g.p,{x:foe.x,y:foe.y+1.8,yaw:0});
  g.mobs=[foe];
  assert.equal(g.startChapelDuel(foe),true);
  g.locked=foe;
  let ms=0,cues=0,response=null,respondAt=Infinity,counterAt=Infinity;
  const decisions=[],outcomes=[];
  for(;ms<30000&&foe.hp>0&&!g.s.dead;ms+=step){
    const block=response==='block'&&ms>=respondAt;
    if(response==='dodge'&&ms>=respondAt){
      g.dodge(1,0);
      respondAt=Infinity;
    }
    const gap=dist(g.p,foe);
    g.tick(step/1000,{block,attack:ms>=counterAt&&gap<2.15,forward:gap>1.85&&!g.timers.evade?1:0});
    if(g.fx.wind===foe){
      const chooseBlock=policy==='react'?foe.attack==='Sweep':pattern[cues%pattern.length]==='B';
      response=chooseBlock?'block':'dodge';
      decisions.push(response);
      cues++;
      respondAt=ms+step+400;
    }
    if(response&&foe.outcome){
      outcomes.push(foe.outcome);
      response=null;
    }
    if(foe.counterWindow>0){
      if(counterAt===Infinity)counterAt=ms+step+300;
    }else counterAt=Infinity;
  }
  return {seed,step,policy,decisions,outcomes,ms,kill:foe.hp<=0,cleared:g.s.chapelDuelCleared===true,hp:g.s.party[0].hp};
}

function median(rows){
  if(!rows.length)return null;
  const times=rows.map(r=>r.ms).sort((a,b)=>a-b);
  return (times[Math.floor((times.length-1)/2)]+times[Math.floor(times.length/2)])/2;
}

module.exports={trial};
if(require.main===module){
  const failures=[];
  for(const policy of ['react','blockFirst','dodgeFirst']){
    const rows=[];
    for(let seed=83001;seed<=83032;seed++)for(const step of [10,20,50]){
      const row=trial(seed,step,policy);
      rows.push(row);
      if(row.kill!==row.cleared||row.cleared!==(policy==='react')||!row.decisions.length||
         (row.cleared&&(!row.outcomes.includes('dodge')||!row.outcomes.some(x=>x==='parry'||x==='block')||row.hp<=0))){
        failures.push(row);
      }
    }
    const wins=rows.filter(r=>r.cleared),deaths=rows.filter(r=>r.hp<=0);
    console.log(policy,JSON.stringify({trials:rows.length,clears:wins.length,deaths:deaths.length,
      medianClearMs:median(wins)}));
  }
  assert.equal(failures.length,0,JSON.stringify(failures.slice(0,3)));
}
