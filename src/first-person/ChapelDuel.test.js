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
  const calls=[],outcomes=[],choices=[];
  const alternate=policy==='alternateBlock'||policy==='alternateDodge';
  let nextDefense=policy==='alternateDodge'?'Slam':'Sweep';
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
      // Alternate on commitment count alone, never on attack type.
      calls.push(foe.attack);
      cue=alternate?nextDefense:foe.attack;
      choices.push(cue);
      if(alternate)nextDefense=nextDefense==='Sweep'?'Slam':'Sweep';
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
  return {deflections,seed,step,policy,calls,choices,outcomes,ms,kill:foe.hp<=0,cleared:g.s.chapelDuelCleared===true,hp:g.s.party[0].hp,enemy:foe.hp};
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

// A streak does not change the chance of the opposite attack. Test both repeat
// directions and make sure a delayed commitment does not consume RNG again.
for(const lastMove of ['Sweep','Slam'])for(const repeatMove of [false,true]){
  const threshold=.5;
  for(const draw of [0,threshold-.001,threshold,.999]){
    let draws=0;
    const actor={lastMove,repeatMove};
    const context={rng:()=>{draws++;return draw;}};
    const expected=draw<threshold?'Sweep':'Slam';
    assert.equal(Expedition.prototype.chapelMove.call(context,actor),expected);
    assert.equal(Expedition.prototype.chapelMove.call(context,actor),expected);
    assert.equal(draws,1,'Pending commitment must not reroll');
  }
}

// Held-out anti-guessing diagnostic: distinct from the within-wind blind
// controller above. Keep this a release gate, not a promise that no lucky
// guess can ever win. A reader must outperform BOTH alternating policies.
const guessing=[];
for(const seed of [517,628,739,850,3130,101,37,149,263,389,907,1201,2027,4099,8191,65537,123456,987654,211,461,727,947,1117,1889,2347,3217,4513,12107,40009,314159])for(const step of [10,20,50]){
  for(const policy of ['react','alternateBlock','alternateDodge']){
    const row=run(seed,step,policy);
    if(policy!=='react')row.choices.forEach((choice,index)=>{
      const startsBlock=policy==='alternateBlock';
      assert.equal(choice,(index%2===0)===startsBlock?'Sweep':'Slam');
    });
    assert.equal(row.cleared,row.kill);
    guessing.push(row);
  }
}
const guessingSummary=Object.fromEntries(['react','alternateBlock','alternateDodge'].map(policy=>{
  const subset=guessing.filter(row=>row.policy===policy);
  return [policy,{wins:subset.filter(row=>row.kill).length,total:subset.length}];
}));
console.log('Chapel held-out attack-reading diagnostic:',JSON.stringify(guessingSummary));
assert.equal(guessingSummary.react.wins,guessingSummary.react.total,'Deliberate defense must remain viable');
for(const policy of ['alternateBlock','alternateDodge']){
  assert.ok(guessingSummary[policy].wins<guessingSummary.react.wins,
    'Reading must beat '+policy+' on matched seeds: '+JSON.stringify(guessingSummary));
}

// Contact has already been established by the melee geometry. A roll
// cannot pass through the marked broad sweep, but heavy and normal
// enemy contact still use the existing evade window.
for(const step of [10,20,50])for(const marked of [false,true])for(const attack of ['Sweep','Slam']){
  const g=new Expedition(book,null,()=>.5);
  const foe=g.mobs.find(m=>m.key==='fangedSkeleton');
  g.s.ix=foe.ix;
  Object.assign(g.p,{x:foe.x,y:foe.y+1.8,yaw:0});
  g.mobs=[foe];
  if(marked)assert.equal(g.startChapelDuel(foe),true);
  foe.attack=attack;
  g.guarding=false;
  const hp=g.s.party[0].hp;
  const result=g.receive(foe,false,foe,step/1000,{
    dt:step/1000,evade:.2,shield:0,parry:0,guardFrom:0
  });
  const swept=marked&&attack==='Sweep';
  assert.equal(result,swept?'hit':'dodge');
  assert.equal(g.s.party[0].hp,hp-(swept?8:0));
}
