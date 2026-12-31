'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

// Solo logic fixture. Observe attack commitment, then respond after a fixed
// delay per animation. No remaining wind timer or roll prediction. This tests
// mechanics only. Human recognition of the rendered poses is a separate gate.
function run(seed,step,policy){
  let state=seed;
  const g=new Expedition(book,null,()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296));
  const foe=g.mobs.find(m=>m.key==='fangedSkeleton');
  g.s.ix=foe.ix;
  Object.assign(g.p,{x:foe.x,y:foe.y+1.8,yaw:0});
  g.mobs=[foe];
  assert.equal(g.startChapelDuel(foe),true);
  g.locked=foe;
  const calls=[],outcomes=[];
  // Blind: block after every cue at 400 ms, then dodge at 730 ms.
  // This defeated every seed with the old .58 s sweep / .91 s slam.
  let swingAt=Infinity,blindAt=Infinity,deflections=0,cue,respondAt=Infinity,ms=0,dodgeIssued=false,opening=Infinity;
  for(;ms<30000&&foe.hp>0&&!g.s.dead;ms+=step){
    const blind=policy==='blind';
    const spam=policy==='held'||policy==='tap',block=policy==='turtle'||
      (blind?ms>=blindAt-330&&ms<blindAt:cue==='Sweep'&&ms>=respondAt&&policy!=='omitBlock'&&!spam);
    if((blind?ms>=blindAt:cue==='Slam'&&ms>=respondAt)&&!dodgeIssued&&!spam&&policy!=='omitDodge'&&policy!=='turtle'){
      g.dodge(1,0);
      dodgeIssued=true;
    }
    const gap=dist(g.p,foe);
    const attack=ms>=swingAt||policy==='held'||policy==='heldWithDefense'||policy==='tap'&&ms%200===0||
      (ms>=opening&&gap<2.15&&policy!=='omitCounter'&&policy!=='turtle');
    g.tick(step/1000,{block,attack,forward:gap>1.85&&!g.timers.evade?1:0});
    if(ms>=swingAt)swingAt=Infinity;
    if(g.fx.guardDeflection)deflections++;
    if(g.fx.wind===foe){
      blindAt=ms+step+730;
      cue=foe.attack;
      calls.push(cue);
      respondAt=ms+step+400;
      dodgeIssued=false;
    }
    if(cue&&foe.outcome){
      outcomes.push(foe.outcome);
      if(policy==='omitBlock'||policy==='omitDodge')swingAt=ms+step+240;
      cue=null;
    }
    if(foe.counterWindow>0){
      if(opening===Infinity){
        opening=ms+step+300;
        if(policy==='omitCounter')swingAt=ms+step+1850;
      }
    }else opening=Infinity;
  }
  return {deflections,seed,step,policy,calls,outcomes,ms,kill:foe.hp<=0,cleared:g.s.chapelDuelCleared===true,hp:g.s.party[0].hp,enemy:foe.hp};
}
const rows=[];
for(const seed of [1,22,73,482,639,1024])for(const step of [10,20,50]){
  for(const policy of ['react','held','tap','omitBlock','omitDodge','omitCounter','turtle','blind','heldWithDefense']){
    rows.push(run(seed,step,policy));
  }
}
if(process.env.CHAPEL_LOG)console.log(JSON.stringify(rows));
const winners=rows.filter(r=>r.policy==='react');
assert.equal(new Set(winners.map(r=>r.calls[0])).size,2,'Both opening attacks occurred');
for(const row of rows){
  assert.equal(row.kill,row.policy==='react',JSON.stringify(row));
  assert.equal(row.cleared,row.kill,JSON.stringify(row));
  if(row.policy.startsWith('omit'))assert.ok(row.deflections>0,JSON.stringify(row));
  if(row.kill){
    assert.ok(row.outcomes.some(x=>x==='block'||x==='parry'));
    assert.ok(row.outcomes.includes('dodge'));
    assert.ok(row.hp>0);
  }
}
assert.deepEqual(run(22,20,'react'),winners.find(r=>r.seed===22&&r.step===20));
