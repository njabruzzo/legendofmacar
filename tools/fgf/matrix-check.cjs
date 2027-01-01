// node tools/fgf/matrix-check.cjs
'use strict';
const assert=require('node:assert/strict');
const {matrix,gripReport}=require('./matrix.cjs');

function trial(policy,fixture='solo',input='keyboard'){
  const edge=(ms,on)=>({ms,on,cmd:'attack'});
  const controls=policy==='held'?[edge(0,true),edge(400,false)]:
    policy==='tap'?[edge(0,true),edge(0,false),edge(200,true),edge(200,false)]:[];
  return {seed:0,frameMs:20,sha256:'a'.repeat(64),fixture,input,policy,controls,combat:[],
    outcome:'death',end:{ms:400,hp:0,foeHp:12,kills:0}};
}

const report=matrix([0]);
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
    report.add(row);
  }
const {totals,trials}=report.finish();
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
console.log('PASS matched Chapel trials');
