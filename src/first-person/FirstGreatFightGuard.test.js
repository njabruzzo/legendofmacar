'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
function duel(dt,policy,roll){
  const g=new Expedition(book,null,()=>roll);
  const foe=g.mobs.find(m=>m.key==='fangedSkeleton');
  g.s.ix=foe.ix;
  Object.assign(g.p,{x:foe.x,y:foe.y+1.8,yaw:0});
  let elapsed=0,parried=false,guarded=false;
  const hp=g.s.party[0].hp;
  while(elapsed<6&&foe.hp>0&&!g.s.dead){
    const block=policy==='timed'&&!parried&&foe.wind>0&&foe.wind<=.15+1e-9;
    g.tick(dt,{block,attack:policy==='held'||parried});
    if(g.message.startsWith('Skeleton guards'))guarded=true;
    if(foe.outcome==='parry')parried=true;
    elapsed+=dt;
  }
  return {guarded,parried,damage:hp-g.s.party[0].hp,kills:g.s.kills,ms:Math.round(elapsed*1000),stamina:g.p.stamina};
}
for(const dt of [.01,.02,.05])for(const roll of [.6,.8]){
  const held=duel(dt,'held',roll),timed=duel(dt,'timed',roll);
  assert.equal(held.guarded,true,'A wounded skeleton rejects frontal spam');
  assert.equal(timed.parried,true);
  assert.equal(timed.kills,1);
  // This is an incremental non-dominance check, not the final balance gate.
  // At 10/20 ms spam still wins 40 ms sooner but costs more stamina.
  assert.ok(held.ms>=timed.ms*.95,'Spam must not be substantially faster');
  assert.ok(held.stamina<timed.stamina,'Timed defense preserves stamina');
  assert.ok(held.damage>=timed.damage);
  assert.deepEqual(held,duel(dt,'held',roll));
  assert.deepEqual(timed,duel(dt,'timed',roll));
}

// An interrupted sweep must not leave an invisible, stale frontal guard.
// Stage a surviving wounded skeleton and exercise the real rune-2 path.
{
  const g=new Expedition(book,null,()=>.6);
  const foe=g.mobs.find(m=>m.key==='fangedSkeleton');
  g.s.ix=foe.ix;
  Object.assign(g.p,{x:foe.x,y:foe.y+1.8,yaw:0});
  g.alert(foe.ix);
  Object.assign(foe,{hp:foe.max-1,wind:.3,skeletonGuard:true});
  g.s.party[2].up=true;
  g.s.party[2].hp=g.s.party[2].max;
  g.s.focus=1;
  assert.equal(g.runeTarget(),foe,'Fixture targets the guarded skeleton');
  g.strike(2);
  assert.equal(g.s.focus,0,'Rune executed');
  assert.ok(foe.hp>0,'Interrupted skeleton survives');
  assert.equal(foe.wind,0,'Rune interrupts the sweep');
  assert.notEqual(foe.skeletonGuard,true,'Interrupt clears the guard');
}


// Recovery is evaluated at the instant of contact, not the start of
// the frame. A fresh hit after recovery ends may raise the guard.
for(const offset of [-.01,0,.01]){
  const g=new Expedition(book,null,()=>.6);
  const foe=g.mobs.find(m=>m.key==='fangedSkeleton');
  g.s.ix=foe.ix;
  Object.assign(g.p,{x:foe.x,y:foe.y+1.8,yaw:0});
  g.alert(foe.ix);
  Object.assign(foe,{hp:100,max:100,yaw:Math.PI,wind:0,stagger:0});
  g.strike();
  assert.equal(g.pendingStrike.target,foe);
  const contact=g.pendingStrike.remaining;
  foe.recovery=contact+offset;
  g.meleeStep(contact);
  assert.ok(foe.hp>0&&foe.hp<100,'Frontal hit connects and survives');
  assert.equal(foe.skeletonGuard===true,offset<=0,'Guard at recovery boundary '+offset);
}

// Orbo's actual shield-bash contact must also clear a surviving guard.
{
  const g=new Expedition(book,null,()=>.95);
  const foe=g.mobs.find(m=>m.key==='fangedSkeleton');
  g.s.ix=foe.ix;
  Object.assign(g.p,{x:foe.x,y:foe.y+1.8,yaw:0});
  g.alert(foe.ix);
  Object.assign(foe,{hp:100,max:100,wind:.3,skeletonGuard:true});
  g.s.party[3].up=true;
  g.s.party[3].hp=g.s.party[3].max;
  g.company=[{ally:3,x:g.p.x,y:g.p.y,wind:.01,recovery:0,enemy:foe}];
  g.kinStep(.02);
  assert.ok(foe.hp>0&&foe.hp<100,'Bash connects and foe survives');
  assert.equal(foe.outcome,'interrupted');
  assert.equal(foe.wind,0);
  assert.notEqual(foe.skeletonGuard,true);
}


// Two simultaneous sweeps: an unguardable flank must not be hidden by a
// guardable frontal warning, regardless of the mob iteration order.
// An earlier frontal attack still wins; this is not predictive retiming.
{
  const g=new Expedition(book,null,()=>.6);
  const foe=g.mobs.find(m=>m.key==='fangedSkeleton');
  Object.assign(g.p,{x:foe.x,y:foe.y,yaw:0});
  const front={...foe,x:g.p.x,y:g.p.y-1.5,aim:Math.PI,wind:.3,duration:.58,attack:'Sweep',casting:false};
  const flank={...foe,x:g.p.x+1.5,y:g.p.y,aim:-Math.PI/2,wind:.3,duration:.58,attack:'Sweep',casting:false};
  // Isolate priority from dungeon cover; preserve real swing geometry.
  g.world.clear=()=>true;
  g.shots=[];
  for(const order of [[front,flank],[flank,front]]){
    g.mobs=order;
    const threat=g.incoming();
    assert.equal(threat.source,flank,'Simultaneous flank takes priority');
    assert.equal(threat.guardable,false);
    assert.equal(threat.sector,2);
  }
  front.wind=.29;
  assert.equal(g.incoming().source,front,'Earlier frontal contact retains priority');
  front.wind=.3;
  flank.aim=0;
  assert.equal(g.incoming().source,front,'A non-contacting flank cannot hide a real warning');
}
