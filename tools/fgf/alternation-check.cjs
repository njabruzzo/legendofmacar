// node tools/fgf/alternation-check.cjs
'use strict';
const assert=require('node:assert/strict');
const {compare,responses}=require('./alternation.cjs');

function recording(fixture,input,policy){
  const dodge=policy==='alternateDodge';
  const cmd=dodge?'dodge':'guard';
  return {fixture,input,policy,seed:42,frameMs:20,sha256:'a'.repeat(64),sprint:true,
    followTarget:{secondary:[],cleared:false},checkpoint:null,rolls:[],resolutions:[],
    outcome:'timeout',end:{ms:30000,hp:30,foeHp:12,kills:0},
    cues:[{ms:100,cue:'Attack',text:'Ahead · Sweep · Block',meter:1,serial:1,attackSerial:1},
      {ms:120,cue:'Attack',text:'Ahead · Sweep · Block',meter:4,serial:2,attackSerial:1,opening:'Guard open · Counter'},
      {ms:500,cue:'',text:'',serial:3,attackSerial:2,meter:null}],
    controls:[{cmd,on:true,ms:500,serial:2},{cmd,on:false,ms:500,serial:2}],
    stamina:{contacts:[],attempts:dodge?[{ms:500,action:'dodge',committed:true}]:[]},
    combat:dodge?[{ms:500,kind:'evade'}]:[]};
}
const rows=['solo','room'].flatMap(f=>['keyboard','touch'].flatMap(i=>
  ['aligned','alternateBlock','alternateDodge'].map(p=>recording(f,i,p))));
const report=compare(rows,[42]);
const slow=structuredClone(rows);
for(const row of slow){
  row.defenseMs=1000;
  row.controls=[];
  row.combat=[];
  row.stamina.attempts=[];
}
const noPress=compare(slow,[42]).groups['42/solo/keyboard'].aligned;
assert.deepEqual(noPress.first,[100,'Ahead · Sweep · Block',null,null]);
assert.equal(noPress.canceled,1);
assert.equal(noPress.pressed,0);
const timed=rows.map(r=>({...r,defenseMs:400}));
assert.deepEqual(compare(timed,[42]),report);
timed[1].defenseMs=300;
assert.throws(()=>compare(timed,[42]),/mixed response/);
assert.deepEqual(compare([...rows].reverse(),[42]),report);
assert.equal(report.totals.aligned.room.timeout,2);
assert.equal(report.groups['42/solo/touch'].alternateDodge.matched,0);
assert.throws(()=>compare(rows.slice(1),[42]),/incomplete/);
assert.throws(()=>compare([...rows,rows[0]],[42]),/duplicate/);
function reject(change,reason){
  const copy=structuredClone(rows);
  change(copy[2]);
  assert.throws(()=>compare(copy,[42]),reason);
}
reject(r=>r.sha256='b'.repeat(64),/mixed/);
reject(r=>r.end.ms=800,/early timeout/);
reject(r=>r.guardMs=200,/options/);
reject(r=>r.controls.pop(),/unreleased/);
reject(r=>r.controls[0].ms=480,/timing/);
reject(r=>r.cues[0].text='Ahead · Slam · Dodge',/unmatched first/);
reject(r=>{r.cues[1].ms=520;r.cues[2].ms=540;},/stale or future/);
reject(r=>r.controls[0].serial=1,/stale or future/);
reject(r=>r.end.kills=77,/inconsistent/);
reject(r=>r.followTarget.cleared=true,/inconsistent/);
reject(r=>r.combat.push({ms:30020,kind:'wind'}),/invalid combat time/);
reject(r=>r.combat.push({ms:640,kind:'incoming',source:'target',result:'hit',taken:0}),/missing hit damage/);
reject(r=>r.combat=[],/acceptance/);
reject(r=>r.combat.push({kind:'incoming',source:'target',ms:640,result:'hit',taken:8}),/unpaired/);

// A reset at the deadline cancels the old response. The next scheduled
// choice still flips even though no guard button was pressed.
const canceled=structuredClone(rows[2]);
canceled.policy='alternateBlock';
canceled.cues=[canceled.cues[0],{...canceled.cues[0],ms:500,serial:2,attackSerial:2}];
for(const edge of canceled.controls)edge.ms=900;
canceled.stamina.attempts[0].ms=canceled.combat[0].ms=900;
assert.equal(responses(canceled).canceled,1);
console.log('Alternation checks passed');
