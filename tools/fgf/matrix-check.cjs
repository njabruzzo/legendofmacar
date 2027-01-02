// node tools/fgf/matrix-check.cjs
'use strict';
const assert=require('node:assert/strict');
const {matrix,gripReport,defenseReport,commitmentReport}=require('./matrix.cjs');

function trial(policy,fixture='solo',input='keyboard'){
  const edge=(ms,on)=>({ms,on,cmd:'attack'});
  const controls=policy==='held'?[edge(0,true),edge(400,false)]:
    policy==='tap'?[edge(0,true),edge(0,false),edge(200,true),edge(200,false)]:[];
  return {seed:0,frameMs:20,sha256:'a'.repeat(64),fixture,input,policy,controls,combat:[],
    outcome:'death',end:{ms:400,hp:0,foeHp:12,kills:0}};
}

const report=matrix([0]),rows=[];
for(const fixture of ['solo','room'])for(const input of ['keyboard','touch'])
  for(const policy of ['full','held','tap','noBlock','noDodge','noCounter','skipBlock','skipDodge']){
    const row=trial(policy,fixture,input);
    if(policy==='noCounter'){
      row.controls=[true,false].map(on=>({ms:100,cmd:'dodge',on}));
      row.combat=[{ms:100,kind:'evade'}];
      row.outcome='timeout';
      row.end={...row.end,ms:30000,hp:14};
    }
    if(policy==='full'){
      row.outcome=fixture==='room'?'other-kill':'kill';
      row.end={...row.end,kills:1,hp:20,foeHp:fixture==='room'?12:0};
    }
    if(fixture==='solo')row.combat.unshift({ms:0,kind:'wind',source:'target',
      move:input==='keyboard'?'Sweep':'Slam'});
    rows.push(row);
    report.add(row);
  }
const {totals,trials,openers,comparisons,sprint}=report.finish();
assert.equal(sprint,false);
assert.equal(comparisons.length,16);
assert.equal(comparisons[0].firstCombat.keyboard.move,'Sweep');
assert.equal(comparisons[0].firstCombat.touch.move,'Slam');
assert.equal(comparisons[0].firstControl,null);
assert.equal(comparisons[0].sameEnd,true);

const matched=matrix([0,1]);
for(const seed of [1,0])for(const original of rows.slice().reverse()){
  const row=structuredClone(original);
  if(seed===1&&row.policy==='full'&&row.fixture==='room'){
    const touch=row.input==='touch';
    row.controls=[{ms:100,on:true,cmd:'forward',serial:touch?5:4},
      {ms:touch?220:200,on:false,cmd:'forward'}];
    if(touch)row.end.hp--;
  }
  if(seed===0&&row.fixture==='room'&&row.policy==='skipBlock'&&row.input==='touch')
    row.controls=[true,false].map(on=>({ms:100,cmd:'dodge',on}));
  matched.add({...row,seed,sprint:true});
}
const running=matched.finish();
assert.equal(running.sprint,true);
assert.equal(running.comparisons.length,32);
const shifted=running.comparisons.find(c=>c.seed===1&&c.fixture==='room'&&c.policy==='full');
assert.deepEqual(shifted.forward,{keyboard:true,touch:true});
assert.equal(shifted.firstControl.index,1);
assert.equal(shifted.firstControl.keyboard.ms,200);
assert.equal(shifted.firstControl.touch.ms,220);
assert.equal(shifted.firstCombat,null);
assert.equal(shifted.sameOutcome,true);
assert.equal(shifted.sameEnd,false);
const extra=running.comparisons.find(c=>c.seed===0&&c.fixture==='room'&&c.policy==='skipBlock');
assert.equal(extra.firstControl.keyboard,null);
assert.equal(extra.firstControl.touch.cmd,'dodge');
for(const flag of [null,0,1,'true','false'])
  assert.throws(()=>matrix([0]).add({...trial('held'),sprint:flag}),/invalid sprint/);
const uniform=matrix([0,1]);
uniform.add({...trial('held'),sprint:true});
assert.throws(()=>uniform.add({...trial('held'),seed:1}),/mixed/);
assert.throws(()=>uniform.add({...trial('held'),seed:1,sprint:false}),/mixed/);
uniform.add({...trial('held'),seed:1,sprint:true});
assert.deepEqual(openers,[
  {seed:0,fixture:'solo',absent:0,moves:['Slam','Sweep'],timesMs:[0]},
  {seed:0,fixture:'room',absent:16,moves:[],timesMs:[]}
]);
assert.equal(trials.length,32);
assert.equal(totals.noCounter.timeout,4);
assert.equal(totals.tap.death,4);
assert.equal(totals.full.kill,2);
assert.equal(totals.full['other-kill'],2);

assert.throws(()=>matrix([]));
assert.throws(()=>matrix([0,0]));
const incomplete=matrix([0]);
incomplete.add(trial('held'));
assert.throws(()=>incomplete.finish(),/missing trial/);
assert.throws(()=>incomplete.add(trial('held')),/duplicate/);
for(const change of [{frameMs:50},{sha256:'b'.repeat(64)},{reduced:true},{seed:1},
  {defenseMs:200},{sprint:true},{outcome:'timeout'},{end:{ms:400,hp:3,foeHp:12,kills:0}}]){
  const mixed=matrix([0]);
  mixed.add(trial('held'));
  assert.throws(()=>mixed.add({...trial('full'),...change}));
}
for(const policy of ['held','tap']){
  const row=trial(policy);
  row.controls[1].ms=20;
  assert.throws(()=>matrix([0]).add(row),/cadence/);
}
for(const [policy,cmd] of [['skipBlock','guard'],['noBlock','guard'],['skipDodge','dodge'],
  ['noDodge','forward'],['noCounter','attack']]){
  const controls=[true,false].map(on=>({ms:100,cmd,on}));
  assert.throws(()=>matrix([0]).add({...trial(policy),controls}),/unexpected/);
}
for(const kind of ['evade','swing'])
  assert.throws(()=>matrix([0]).add({...trial('noCounter'),combat:[{ms:100,kind}]}),/without/);
assert.throws(()=>matrix([0]).add({...trial('full'),outcome:'timeout',
  end:{ms:200,hp:42,foeHp:12,kills:0}}),/early timeout/);
const retry=matrix([0]);
assert.throws(()=>retry.add({...trial('held'),controls:[]}),/cadence/);
retry.add(trial('held'));
for(const [outcome,foeHp,kills] of [['other-kill',12,1],['kill',0,0]]){
  const end={ms:400,hp:2,foeHp,kills};
  assert.throws(()=>matrix([0]).add({...trial('full'),end,outcome}),/kill count/);
}
const dodge=[true,false].map(on=>({ms:120,cmd:'dodge',on}));
for(const times of [[100],[120,140]]){
  const combat=times.map(ms=>({ms,kind:'evade'}));
  assert.throws(()=>matrix([0]).add({...trial('full'),controls:dodge,combat}),/without dodge/);
}
assert.throws(()=>matrix([0]).add({...trial('held'),
  combat:[{kind:'swing',ms:100,counter:'false'}]}),/counter flag/);
assert.throws(()=>matrix([0]).add({...trial('full'),
  controls:dodge.map(c=>({...c,ms:400}))}),/press at/);
// Only exact frames count. A cancelled pending strike may emit a contact.
const point={inView:true,alpha:255,screenX:20,screenY:30};
const pose={ms:200,drop:0,opacity:1,points:[point,{...point,screenX:70}]};
const sample={
  ...trial('held'),reduced:false,grips:[pose],
  combat:[{kind:'swing',ms:0,aim:'target',counter:false},{kind:'contact',ms:200}],
  resolutions:[{startMs:0,ms:200,aim:'target',result:'guard'}]
};
assert.equal(gripReport(trial('held')),null);
const inspect=grips=>gripReport({...sample,grips});
assert.equal(inspect([pose]).guard.both,1);
const pixel={inView:true,alpha:255};
assert.equal(inspect([{...pose,points:[pixel,pixel]}]).guard.missingPositions,1);
assert.throws(()=>inspect([{...pose,points:[point,point]}]),/overlapping/);
for(const screenX of [-1,NaN,Infinity,undefined])
  assert.throws(()=>inspect([{...pose,points:[point,{...point,screenX}]}]),/coordinates/);
assert.equal(inspect([{...pose,ms:180},{...pose,ms:220}]).guard.missing,1);
for(const change of [{drop:1},{opacity:.99}])
  assert.equal(inspect([{...pose,...change}]).guard.loweredOrFaded,1);
for(const bad of [{...point,inView:false},{...point,alpha:254},{...point,alpha:null}]){
  const report=inspect([{...pose,ms:180,points:[point,bad]},{...pose,points:[bad,point]}]);
  assert.equal(report.raised,2);
  assert.equal(report.both,0);
  assert.equal(report.guard.offscreenOrNotOpaque,1);
}
for(const result of ['hit','miss','cancel','pending']){
  const report=gripReport({...sample,resolutions:[{...sample.resolutions[0],result}]});
  assert.equal(report.guard.both,0);
  if(result==='hit'||result==='miss')assert.equal(report[result].both,1);
  else assert.equal(report[result],1);
}
assert.throws(()=>inspect([pose,pose]),/time/);
assert.throws(()=>inspect([{...pose,points:[point]}]),/sample/);
assert.throws(()=>gripReport({...sample,resolutions:[]}),/unpaired/);
assert.throws(()=>gripReport({...sample,resolutions:[{...sample.resolutions[0],startMs:20}]}),/resolution/);
const withGrips=matrix([0]);
withGrips.add(sample);
assert.throws(()=>withGrips.add(trial('tap')),/mixed/);
const sweep={ms:500,move:'Sweep',result:'block',guard:true,sweep:true,slam:false,window:0};
const slam={ms:1500,move:'Slam',result:'dodge',guard:true,sweep:false,slam:true,window:0};
const open=c=>({...c,guard:false,sweep:false,slam:false,window:1.6});
function duel(contacts,start=1600,result='hit'){
  const controls=[];
  const combat=contacts.flatMap(({ms,move,result})=>[
    ...(['block','parry','hit'].includes(result)?[{kind:'incoming',source:'target',ms,result,taken:result==='block'?2:result==='hit'?8:0}]:[]),
    {kind:'resolved',source:'target',ms,move,result}
  ]);
  const resolutions=[];
  const hit=result==='hit';
  if(start!==null){
    controls.push({ms:start,cmd:'attack',on:true});
    combat.push({kind:'swing',ms:start,aim:'target',counter:true});
    resolutions.push({startMs:start,ms:start+200,aim:'target',result,damage:hit?12:0});
    if(hit)combat.push({kind:'damage',source:'target',ms:start+200,hp:0});
  }
  return {frameMs:20,controls,combat,stamina:{contacts},resolutions,end:{ms:30000,foeHp:hit?0:12}};
}
const earned=[sweep,open(slam)];
const orphan=duel(earned);
orphan.combat.splice(2,0,{kind:'incoming',source:'target',ms:1000,result:'hit',taken:8});
assert.throws(()=>defenseReport(orphan),/unpaired marked impact/);
const hit={...sweep,ms:1000,result:'hit',sweep:false};
const second={...hit,move:'Slam',ms:2000};
const rebuilt=[sweep,hit,slam,second,{...sweep,ms:2500},open({...slam,ms:3000})];
const failed=duel(rebuilt,3200,'miss');
failed.combat.splice(7,0,{kind:'incoming',source:'other',ms:2400,result:'hit',taken:4});
const interrupted={ms:1000,move:'Sweep',taken:8,lostCredit:'Sweep',nextHitMs:2000,
  firstOpenDelayMs:null,openings:0,counterHitMs:null};
const reopened={ms:2000,move:'Slam',taken:8,lostCredit:'Slam',nextHitMs:null,
  firstOpenDelayMs:1000,openings:1,counterHitMs:null};
assert.deepEqual(defenseReport(failed).afterHits,[interrupted,reopened]);
assert.deepEqual(defenseReport(duel(rebuilt,3200)).afterHits,
  [interrupted,{...reopened,counterHitMs:3400}]);
assert.deepEqual(defenseReport(duel(earned)).afterHits,[]);
const zero=duel(rebuilt,3200);
zero.combat.find(e=>e.kind==='incoming'&&e.result==='hit').taken=0;
assert.throws(()=>defenseReport(zero),/missing hit damage/);
for(const patch of [{guard:false},{sweep:true},{slam:true},{window:.1}])
  assert.throws(()=>defenseReport(duel([sweep,{...hit,...patch}],null,'none')),/guard|unearned/);
const reverse=[{...slam,ms:4000},open({...sweep,ms:5000})];
const success=duel([sweep,{...sweep,ms:1000,result:'parry'},open(slam)]);
success.combat.splice(2,0,
  {kind:'resolved',source:'other',ms:600,move:'Sweep',result:'hit'});
assert.deepEqual(defenseReport(success).openings,
  [{first:'Sweep',ms:1500,windowMs:1600,attempts:1,hitMs:1800}]);
// A room hit before the counter must never stand in for its exact sample.
const roomCounter={...duel(earned),reduced:false,
  grips:[pose,{...pose,ms:1780},{...pose,ms:1820}]};
roomCounter.combat.unshift({kind:'swing',ms:0,aim:'other',counter:false});
roomCounter.resolutions.unshift({startMs:0,ms:200,aim:'other',result:'hit',damage:4});
const pooled=gripReport(roomCounter);
assert.equal(pooled.hit.both,1);
assert.deepEqual(pooled.markedCounter,{ms:1800,status:'missing'});
for(const [change,status] of [
  [{},'both'],[{opacity:.9},'loweredOrFaded'],[{points:[pixel,pixel]},'missingPositions'],
  [{points:[point,{...point,inView:false}]},'offscreenOrNotOpaque']
]){
  const exact=structuredClone(roomCounter);
  exact.grips.splice(2,0,{...pose,ms:1800,...change});
  assert.deepEqual(gripReport(exact).markedCounter,{ms:1800,status});
}
assert.equal(gripReport(sample).markedCounter,null);
assert.equal(gripReport({...duel(earned,1600,'guard'),reduced:false,grips:[pose]}).markedCounter,null);
const badFlag=structuredClone(roomCounter);
badFlag.combat.find(e=>e.kind==='swing'&&e.aim==='target').counter='false';
assert.throws(()=>gripReport(badFlag),/counter flag/);

const unused=duel([...earned,...reverse],null,'none');
assert.deepEqual(defenseReport(unused).openings.map(o=>[o.first,o.attempts]),
  [['Sweep',0],['Slam',0]]);
for(const result of ['miss','guard','cancel','pending'])
  assert.equal(defenseReport(duel(earned,3000,result)).openings[0].hitMs,null);
assert.equal(defenseReport(duel(reverse,5000)).openings[0].hitMs,5200);
assert.throws(()=>defenseReport(duel([open(slam)])),/unearned window/);
assert.throws(()=>defenseReport(duel([sweep,{...sweep,ms:1000,result:'hit',sweep:false},open(slam)])),/unearned window/);
assert.throws(()=>defenseReport(duel([sweep,slam])),/missing earned/);
assert.throws(()=>defenseReport(duel(earned,1400)),/outside opening/);
assert.throws(()=>defenseReport(duel(earned,2900)),/late counter/);
assert.throws(()=>defenseReport(duel(earned,3100)),/outside opening/);
const free=duel(earned);
free.combat.find(e=>e.kind==='swing').counter=false;
assert.throws(()=>defenseReport(free),/without counter/);
for(const [mutate,reason] of [
  [r=>r.combat[0].result='hit',/inconsistent incoming/],
  [r=>r.controls=[],/fresh press/],
  [r=>r.resolutions[0].ms=1620,/impact time/],
  [r=>r.resolutions[0].damage=1,/counter damage/]
]){
  const row=duel(earned);
  mutate(row);
  assert.throws(()=>defenseReport(row),reason);
}
const tooSoon=duel(earned,1500);
tooSoon.combat.splice(2,0,tooSoon.combat.splice(3,1)[0]);
assert.throws(()=>defenseReport(tooSoon),/before opening/);
assert.throws(()=>defenseReport(duel([sweep,{...open(slam),ms:500}])),/simultaneous/);
const wind=(ms,move='Sweep')=>({ms,move,source:'target',kind:'wind'});
const resolved=(ms,move)=>({...wind(ms,move),kind:'resolved',result:'miss'});
assert.deepEqual(commitmentReport([]),
  {firstWindMs:null,moves:[],windMs:[],gapsMs:[],repeats:0,pending:false});
const attacks=[wind(100),{...wind(150,'Slam'),source:'other'},resolved(650),
  {...resolved(700,'Slam'),source:'other'},wind(1500),resolved(2100),wind(3300,'Slam')];
assert.deepEqual(commitmentReport(attacks),{
  firstWindMs:100,moves:['Sweep','Sweep','Slam'],windMs:[550,600],
  gapsMs:[850,1200],repeats:1,pending:true
});
assert.equal(commitmentReport([...attacks,resolved(3900,'Slam')]).pending,false);
assert.equal(commitmentReport([wind(0),resolved(580),wind(1400)]).repeats,1);
for(const invalid of [[wind(0),wind(20)],[resolved(20)],[wind(0),resolved(580,'Slam')],
  [wind(0),resolved(580),wind(580)],[wind(0),{...resolved(580),result:null}]]){
  assert.throws(()=>commitmentReport(invalid));
}
console.log('PASS matched Chapel trials');
