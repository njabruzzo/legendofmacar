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
console.log('Chapel defense progress: '+checks+' assertions passed');
