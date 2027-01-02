// node tools/fgf/notice-check.cjs
'use strict';
const assert=require('node:assert/strict');
const {promotions,pair,compareControls,sharedWinds,choiceImpact}=require('./notice.cjs');
function trace(secondaryResponse){
  const text='Ahead · Slam · Dodge',label='Chapel · '+text;
  const ms=secondaryResponse?500:540;
  return {policy:'aligned',secondaryResponse,frameMs:20,
    cues:[{ms:140,cue:'Attack',text,meter:15,serial:1,attackSerial:1}],
    noticeMeters:[
      {ms:80,label,meter:null,bar:null,start:80,applied:80},
      {ms:100,label,meter:null,bar:5,start:100,applied:100},
      {ms:120,label,meter:null,bar:10,start:100,applied:120},
      {ms:140,label:'',bar:null,text,meter:15,start:100,applied:secondaryResponse?100:140}
    ],
    controls:[{ms,on:true,cmd:'dodge',serial:1},{ms,on:false,cmd:'dodge',serial:1}],
    combat:[{ms,kind:'evade'}],resolutions:[],followTarget:{cleared:false},
    stamina:{contacts:[],attempts:[{ms,action:'dodge',committed:true}]},
    outcome:'timeout',end:{ms:30000,hp:42,foeHp:12,kills:0}};
}
const control=trace(false),early=trace(true);
const result=pair(control,early);
assert.equal(result.changed.pressMs,500);
assert.equal(result.changed.primaryDueMs,540);
const gap=trace(true);
gap.noticeMeters.splice(2,1);
assert.throws(()=>promotions(gap),/gap/);
for(const change of [
  r=>r.noticeMeters[1].bar=null,
  r=>r.noticeMeters[2].bar=4,
  r=>r.noticeMeters[2].label='Chapel · Left · Slam · Dodge',
  r=>r.noticeMeters[3].meter=9,
  r=>r.noticeMeters[3].applied=140,
  r=>r.cues[0].text='Ahead · Sweep · Block'
]){
  const bad=trace(true);
  change(bad);
  assert.throws(()=>promotions(bad),/continuity|clock/);
}
const negative=trace(true);
negative.noticeMeters[1].bar=-1;
assert.throws(()=>promotions(negative),/invalid meter width/);
const prior=trace(false);
prior.combat.unshift({ms:20,kind:'wind',source:'target',move:'Slam'});
assert.throws(()=>pair(prior,early),/different combat/);
const unequal=trace(false);
unequal.noticeMeters[1].bar=6;
assert.throws(()=>pair(unequal,early),/visible history/);
const unchanged=trace(true);
unchanged.noticeMeters=[];
const passive=structuredClone(unchanged);
passive.secondaryResponse=false;
for(const row of [unchanged,passive]){
  row.controls=control.controls;
  row.combat=control.combat;
  row.stamina=control.stamina;
}
assert.equal(pair(passive,unchanged).changed,null);
assert.throws(()=>pair(control,unchanged),/different visible history/);
// Changing every displayed instruction must leave the masked clock intact.
function masked(enabled,policy){
  const row=trace(enabled);
  row.meterHandoff=true;
  row.policy=policy;
  row.noticeMeters[1].bar=0;
  row.noticeMeters[1].label='Chapel · Left · Sweep · Parry';
  row.noticeMeters[2].label='Chapel · Behind · Slam · Step clear';
  row.noticeMeters[3].text=row.cues[0].text='Right · Sweep · Block';
  return row;
}
const blind=masked(true,'alternateDodge');
assert.equal(pair(masked(false,'alternateDodge'),blind).changed.pressMs,500);
assert.throws(()=>pair(control,blind),/incompatible/);
assert.throws(()=>pair(masked(false,'alternateBlock'),blind),/incompatible/);
for(const edit of [
  r=>r.noticeMeters[1].bar=null,
  r=>r.noticeMeters[3].label='Chapel · Right · Sweep · Block',
  r=>r.noticeMeters[3].meter=9,
  r=>r.cues[0].cue='Counter'
]){
  const bad=structuredClone(blind);
  edit(bad);
  assert.throws(()=>promotions(bad),/continuity|clock/);
}
const rewind=structuredClone(blind);
rewind.noticeMeters[1].bar=12;
rewind.noticeMeters[2].start=120;
rewind.noticeMeters[3].start=rewind.noticeMeters[3].applied=120;
assert.equal(promotions(rewind).get(1),120);
const wrong=masked(true,'alternateBlock');
assert.throws(()=>pair(masked(false,'alternateBlock'),wrong),/policy mismatch/);
const named={...trace(true),warnings:[],rolls:[]};
const same={...structuredClone(named),policy:'alternateDodge'};
assert.deepEqual(compareControls(named,same),{sharedPresses:1,difference:null});
const different=structuredClone(same);
different.policy='alternateBlock';
different.controls[0].cmd='guard';
different.controls[1].cmd='guard';
different.combat=[];
different.stamina.attempts=[];
different.cues.push({ms:500,cue:'',serial:2});
assert.deepEqual(compareControls(named,different),{sharedPresses:0,
  difference:{ms:500,serial:1,cueText:named.cues[0].text,aligned:'dodge',alternate:'guard'}});
for(const edit of [
  r=>r.controls.shift(),
  r=>r.controls[0].ms+=20,
  r=>r.controls[0].cmd='forward',
  r=>r.cues[0].text='Ahead · Sweep · Parry',
  r=>r.combat.push({ms:480,kind:'evade'}),
  r=>r.stamina.contacts.push({ms:480})
]){
  const bad=structuredClone(different);
  edit(bad);
  assert.throws(()=>compareControls(named,bad),/difference|different/);
}
same.end.hp--;
assert.throws(()=>compareControls(named,same),/different recordings/);
const wind=(ms,source='target',move='Sweep')=>({ms,source,move,kind:'wind'});
const resolve=(...args)=>({...wind(...args),kind:'resolved',result:'miss'});
const room={fixture:'room',frameMs:20,end:{ms:1800,kills:0,foeHp:12},followTarget:{secondary:[]},combat:[
  wind(20,'other'),wind(100),resolve(100,'other'),resolve(680),wind(800,'other'),
  wind(900),resolve(1380,'other'),resolve(1480),wind(1600,'target','Slam')
]};
assert.deepEqual(sharedWinds(room,900),{pressMs:900,endMs:900,firstWindMs:100,moves:['Sweep'],
  gapsMs:[],repeats:0,transitions:0,pending:false,flankerWinds:2,overlapMs:[0]});
const prefix=sharedWinds(room,1100);
assert.deepEqual(prefix,{pressMs:1100,endMs:1100,firstWindMs:100,moves:['Sweep','Sweep'],
  gapsMs:[220],repeats:1,transitions:1,pending:true,flankerWinds:2,overlapMs:[0,200]});
const later=structuredClone(room);
later.combat.splice(6,3,resolve(1100),resolve(1100,'other'),wind(1200));
assert.deepEqual(sharedWinds(later,1100),prefix);
assert.equal(sharedWinds(later).repeats,2);
assert.deepEqual(sharedWinds(room).overlapMs,[0,480,0]);
const interrupted=structuredClone(room);
interrupted.combat.splice(6,1);
interrupted.end.kills=1;
assert.throws(()=>sharedWinds(interrupted),/flanker death history/);
interrupted.followTarget.secondary=[{ms:1040}];
assert.deepEqual(sharedWinds(interrupted).overlapMs,[0,140,0]);
assert.throws(()=>sharedWinds({...room,fixture:'solo'}),/unexpected flanker/);
assert.throws(()=>sharedWinds({...room,combat:[resolve(400,'other')]}),/unmatched wind/);
// A flanker resolves first. Only the already committed marked Slam
// corresponds to the recorded warning, even when Dodge hides it at 500.
const decision={ms:500,serial:1,aligned:'dodge',alternate:'guard'};
const reader=trace(true);
reader.fixture='room';
reader.warnings=[{...reader.cues[0],source:'target'}];
reader.dodgeDecisions=[{ms:500,serial:1,attackSerial:1,warningIndex:0}];
reader.combat=[wind(40,'other'),wind(100,'target','Slam'),resolve(620,'other'),
  {...resolve(680,'target','Slam'),result:'dodge'}];
const guess=structuredClone(reader);
guess.controls=[{ms:500,serial:1,cmd:'guard',on:true}];
guess.combat[3].result='hit';
guess.combat.splice(3,0,{kind:'incoming',source:'target',ms:680,result:'hit',taken:12});
reader.warnings.push({ms:500,text:'',source:null,serial:2,attackSerial:2});
const impact=choiceImpact(reader,guess,decision);
assert.equal(impact.extraDamage,12);
assert.equal(impact.windMs,100);
assert.equal(impact.aligned.ms,680);
assert(impact.aligned.otherResolution&&!impact.aligned.laterInput);
assert.equal(choiceImpact(reader,guess,null),null);
const pending=structuredClone(guess);
pending.combat.length=3;
assert.equal(choiceImpact(reader,pending,decision).extraDamage,null);
pending.combat.push(wind(800,'target','Slam'));
assert.throws(()=>choiceImpact(reader,pending,decision),/unmatched attack/);
const tied=structuredClone(reader);
tied.combat.splice(2,0,resolve(500,'target','Slam'));
assert.equal(choiceImpact(tied,guess,decision).status,'outsideWind');
const stale=[reader,guess].map(r=>structuredClone(r));
for(const r of stale)r.combat[1].ms=160;
assert.equal(choiceImpact(...stale,decision).status,'outsideWind');
const flanking=[reader,guess].map(r=>structuredClone(r));
for(const r of flanking){
  r.warnings[0].source='other';
  r.warnings[0].text='Left · Sweep · Block';
}
assert.equal(choiceImpact(...flanking,decision).extraDamage,0);
flanking[0].combat[2].result=null;
const aborted=choiceImpact(...flanking,decision);
assert.equal(aborted.status,'unresolved');
assert.equal(aborted.extraDamage,null);
const badIndex=structuredClone(reader);
badIndex.dodgeDecisions[0].warningIndex=1;
assert.throws(()=>choiceImpact(badIndex,guess,decision),/pre-dodge/);
const unknown=structuredClone(reader),other=structuredClone(guess);
unknown.warnings[0].source=other.warnings[0].source='unknown';
assert.equal(choiceImpact(unknown,other,decision).status,'unknown');
const rejected=structuredClone(reader);
rejected.stamina.attempts[0].committed=false;
rejected.controls.push({ms:600,serial:1,cmd:'guard',on:true});
const retry=choiceImpact(rejected,guess,decision);
assert(!retry.dodgeStarted&&retry.aligned.laterInput);
console.log('Secondary notice checks passed');
