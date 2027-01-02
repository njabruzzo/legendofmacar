'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('./Underworld'),'utf8');
function load(s){
  const cut=(a,b)=>{const start=s.indexOf(a),end=s.indexOf(b,start);assert.ok(start>=0&&end>start);return s.slice(start,end);};
  const restore=cut("          if(m.chapelDuel===true&&m.key==='fangedSkeleton'&&m.hp>0){","          // Only an active saved roll");
  const contact=cut('    chapelContact(','    canRiposte(');
  return new Function('restoredSeconds','countdown','return {restore(m){'+restore+'},contact:({'+contact+'}).chapelContact};')(
    (m,k,max)=>Number.isFinite(m[k])?Math.max(0,Math.min(max,m[k])):0,(r,dt)=>Math.max(0,r-dt));
}
const {restore,contact}=load(source);
let checks=0;
for(const sweep of [true,false,undefined,null,'false','true',0,1])
for(const slam of [true,false,undefined,null,'false','true',0,1])
for(const window of [0,.4,1.6]){
  const m={chapelDuel:true,key:'fangedSkeleton',hp:10,counterWindow:window,caughtSweep:sweep,evadedSlam:slam};
  restore(m);
  const valid=!window&&!(sweep===true&&slam===true);
  assert.equal(m.caughtSweep,valid&&sweep===true);
  assert.equal(m.evadedSlam,valid&&slam===true);
  assert.equal(m.skeletonGuard,!window);
  assert.equal(m.counterWindow,window);
  checks+=4;
}
for(const first of ['Sweep','Slam'])for(const sweepOutcome of ['block','parry'])for(const elapsed of [0,.01,.04]){
  const second=first==='Sweep'?'Slam':'Sweep';
  const outcome=a=>a==='Sweep'?sweepOutcome:'dodge';
  const m={caughtSweep:false,evadedSlam:false,counterWindow:0,cd:0};
  const g={message:''};
  Object.assign(m,{attack:first,outcome:outcome(first)});
  contact.call(g,m,elapsed);
  assert.equal(m.counterWindow,0);
  assert.equal(m.skeletonGuard,true);
  assert.equal(g.message,first==='Sweep'?'Sweep defended · Read the blade':'Heavy dodged · Read the blade');
  Object.assign(m,{attack:second,outcome:'hit'});g.message='Impact';
  contact.call(g,m,elapsed);
  assert.equal(m.caughtSweep,false);
  assert.equal(m.evadedSlam,false);
  assert.equal(g.message,'Impact');
  Object.assign(m,{attack:first,outcome:outcome(first)});
  contact.call(g,m,elapsed);
  Object.assign(m,{attack:second,outcome:outcome(second)});
  contact.call(g,m,elapsed);
  assert.equal(m.counterWindow,1.6-elapsed);
  assert.equal(m.skeletonGuard,false);
  assert.equal(m.caughtSweep,false);
  assert.equal(m.evadedSlam,false);
  assert.equal(g.message,'Guard open · Counter now');
  checks+=11;
}
// A missed defense must not leave the previous earned-credit message visible.
for(const first of ['Sweep','Slam'])for(const bad of ['hit','miss','ward','dodge','block','parry']){
  const second=first==='Sweep'?'Slam':'Sweep';
  if(second==='Slam'?bad==='dodge':['block','parry'].includes(bad))continue;
  const m={caughtSweep:false,evadedSlam:false,counterWindow:0,cd:0,attack:first,outcome:first==='Sweep'?'parry':'dodge'};
  const g={message:''};
  contact.call(g,m,0);
  Object.assign(m,{attack:second,outcome:bad});
  contact.call(g,m,0);
  assert.equal(g.message,'Defense sequence reset · Read the blade');
  assert.equal(m.caughtSweep,false);
  assert.equal(m.evadedSlam,false);
  assert.equal(m.counterWindow,0);
  checks+=4;
}
// Counter readiness and contact use the same deadline even if a restored
// foe has mismatched stagger and counter timers. Ordinary foes use stagger.
const {timing}=require('./Maul');
const expiry=source.match(/const beforeExpiry=([^;]+);/)[1];
const riposteSource=source.slice(source.indexOf('    canRiposte('),source.indexOf('    defenseHint('));
const canRiposte=new Function('maulTiming','beforeExpiry','return ({'+riposteSource+'}).canRiposte')(timing,new Function('return '+expiry)());
for(const chapelDuel of [true,false])for(const counterWindow of [0,.1,.2,.2000000001,.200001,.4,1.6])
for(const stagger of [0,.1,.2,.4,1.6])for(const ready of [true,false]){
  const m={chapelDuel,counterWindow,stagger};
  const g={canCounter:(target,aim)=>target===m&&aim===ready&&ready};
  assert.equal(canRiposte.call(g,m,ready),ready&&((chapelDuel?counterWindow:stagger)-timing.contact>1e-9));
  checks++;
}
// A queued valid attack remains locked across reload and repeated selection;
// invalid saved/runtime values must not become a third, unanswerable move.
const choiceSource=source.slice(source.indexOf('    chapelMove('),source.indexOf('    chapelContact('));
const choose=new Function('return ({'+choiceSource+'}).chapelMove')();
for(const queued of ['Sweep','Slam','Cast','Pounce','',null,undefined,true,0,{},[]])
for(const roll of [0,.49,.5,.99]){
  const valid=queued==='Sweep'||queued==='Slam';
  const expected=valid?queued:roll<.5?'Sweep':'Slam';
  const m={chapelDuel:true,key:'fangedSkeleton',hp:10,nextMove:queued};
  restore(m);
  assert.equal(m.nextMove,valid?queued:undefined);
  let draws=0;
  const g={rng(){draws++;return roll;}};
  assert.equal(choose.call(g,m),expected);
  assert.equal(choose.call(g,m),expected);
  assert.equal(draws,valid?0:1);
  const runtime={nextMove:queued};
  assert.equal(choose.call(g,runtime),expected);
  assert.equal(choose.call(g,runtime),expected);
  assert.equal(draws,valid?0:2);
  checks+=7;
}

// A restored active wind must never coexist with a counter opening.
for(const wind of [0,.01,.25,.58])for(const window of [0,.2,.4,1.6])
for(const [caughtSweep,evadedSlam] of [[false,false],[true,false],[false,true],[true,true]]){
  const m={chapelDuel:true,key:'fangedSkeleton',hp:10,wind,counterWindow:window,caughtSweep,evadedSlam};
  restore(m);
  assert.equal(m.counterWindow,wind>0?0:window);
  assert.equal(m.skeletonGuard,wind>0||!window);
  assert.equal(m.caughtSweep,!window&&caughtSweep&&!evadedSlam);
  assert.equal(m.evadedSlam,!window&&evadedSlam&&!caughtSweep);
  assert.equal(m.wind,wind);
  checks+=5;
}
console.log('Chapel defense progress: '+checks+' assertions passed');
