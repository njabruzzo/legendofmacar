// node tools/fgf/sweep-check.cjs
'use strict';
const assert=require('node:assert/strict');
const {trace}=require('./sweep.cjs');
function trial(){
  const combat=[{ms:0,kind:'wind',source:'target',move:'Sweep'},
    {ms:0,kind:'evade'},
    {ms:60,kind:'incoming',source:'target',result:'hit',taken:8},
    {ms:60,kind:'resolved',source:'target',move:'Sweep',result:'hit'}];
  const warnings=[{ms:0,text:'Ahead · Sweep · Block'},{ms:0,text:''}];
  const windPath=[0,20,40].map(ms=>({ms,move:'Sweep',warningIndex:ms?1:0,
    primary:ms?'':warnings[0].text,secondary:'',sight:true,shield:0,
    seconds:(60-ms)/1000,evade:ms?(270-ms)/1000:0,
    player:[0,-2],attacker:[0,0],distance:2,offset:0,aim:0}));
  return {frameMs:20,combat,warnings,windPath};
}
const hit=trace(trial())[0];
assert.deepEqual([hit.blankFrames,hit.firstBlankMs,hit.frames.blank],[2,20,2]);
for(const change of [
  p=>p.sight=false,
  p=>p.shield=1,
  p=>{p.distance=2.72;p.player[1]=-2.72;},
  p=>{p.offset=1.05;p.aim=-1.05;},
  p=>p.secondary='Chapel · Ahead · Sweep · Step clear'
]){
  const row=trial();
  change(row.windPath[2]);
  const result=trace(row)[0];
  assert.equal(result.frames.blank,1);
  assert.equal(result.blankFrames,0);
  assert.equal(result.firstBlankMs,null);
}
const tie=trial();
tie.combat[1].ms=0;
tie.combat[0].ms=210;
tie.combat=[tie.combat[1],tie.combat[0],...tie.combat.slice(2)];
tie.combat[2].ms=tie.combat[3].ms=270;
for(const p of tie.windPath){p.ms+=210;p.evade=p.seconds;}
tie.warnings.forEach(w=>w.ms=210);
assert.equal(trace(tie)[0].frames.eligible,0);
const flanker=trial();
flanker.warnings.push({ms:40,text:'Left · Sweep · Block',source:'other'});
Object.assign(flanker.windPath[2],{primary:flanker.warnings[2].text,warningIndex:2});
assert.equal(trace(flanker)[0].frames.unconfirmedSweep,1);
assert.equal(trace(flanker)[0].frames.markedPrimary,0);
for(const change of [{seconds:.35},{evade:0},{shield:-1}]){
  const bad=trial();
  Object.assign(bad.windPath[2],change);
  assert.throws(()=>trace(bad),/wind inconsistent|accepted input|timers/);
}
const miss=trial();
miss.combat.pop();
miss.combat[2]={kind:'resolved',ms:60,source:'target',move:'Sweep',result:'dodge'};
assert.deepEqual(trace(miss),[]);
const stale=trial();
stale.windPath[0].warningIndex=1;
stale.windPath[0].primary='';
assert.throws(()=>trace(stale),/HUD/);
const absent=trial();
absent.windPath.splice(1,1);
assert.throws(()=>trace(absent),/missing wind/);
const noRoll=trial();
noRoll.combat.splice(1,1);
assert.throws(()=>trace(noRoll),/accepted input/);
console.log('Sweep observation checks passed');
