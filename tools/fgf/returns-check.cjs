// node returns-check.cjs  (synthetic warning and combat changes only)
'use strict';
const assert = require('node:assert/strict');
const {analyze} = require('./returns.cjs');
const blank = (ms,text='') => ({ms,text,source:null});
const slam = (ms,source='target',text='Ahead · Slam · Dodge') => ({ms,text,source});
const sweep = ms => ({ms,text:'Left · Sweep · Block',source:'other'});
const wind = (ms,source='target',move='Slam') => ({ms,kind:'wind',source,move});
const incoming = (ms,source,taken) => ({ms,kind:'incoming',source,result:taken?'hit':'miss',taken});
const resolved = (ms,source='target',move='Slam',result='miss') =>
  ({ms,kind:'resolved',source,move,result});
const trace = (warnings,combat=[wind(100),resolved(680)]) => ({
  fixture:'room',input:'touch',policy:'full',frameMs:20,
  warnings:[blank(0),...warnings],combat,end:{ms:1400}
});
const mark = (lost,back) =>
  ({source:'target',move:'Slam',wind:100,lost,back,contact:680,remainingMs:680-back,result:'miss',damage:0});
let cases=0;
function check(name,row,expected=[],pending=0){
  const report=analyze(row);
  assert.deepEqual(report.returns.map(({beforeText,backText,textChanged,...record})=>record),expected,name);
  assert.equal(report.pending,pending,name);
  cases++;
}
const gap=[slam(100),blank(220),slam(660)];
check('last frame return and spatial miss',trace(gap),[mark(220,660)]);
check('nonattack text does not move loss',trace([
  slam(100),slam(200,'target','Ahead · Slam · Step clear'),blank(280),
  blank(480,'↖ Nearby · Opening · Strike'),blank(520),slam(660),blank(680)
],[wind(100),{ms:200,kind:'evade'},incoming(680,'target',12),resolved(680,'target','Slam','hit')]),
[{...mark(280,660),result:'hit',damage:12}]);
check('other actor returns, target hit on same tick',trace([
  sweep(100),slam(300),sweep(640),blank(680)
],[wind(100,'other','Sweep'),wind(100),incoming(680,'target',8),incoming(680,'other',0),
   resolved(680,'target','Slam','hit'),resolved(680,'other','Sweep')]),[{...mark(300,640),source:'other',move:'Sweep'}]);
check('first gap per attack',trace([...gap.slice(0,2),slam(320),blank(400),slam(500)]),[mark(220,320)]);
check('unknown breaks attribution',trace([slam(100),blank(220),slam(240,'unknown'),slam(320)]));
check('known span restarts evidence',trace([
  slam(100),slam(200,'unknown'),slam(300),blank(380),slam(560)
]),[mark(380,560)]);
check('same tick blank',trace([slam(100),blank(220),slam(220)]));
check('same tick first flash',trace([slam(100),blank(100),slam(220)]));
check('same tick return flash',trace([...gap,blank(660)]));
check('advice sector and serial changes',trace([
  slam(100),slam(180,'target','Front left · Slam · Step clear'),{...slam(280),attackSerial:3}
]));
check('first promotion',trace([blank(220),slam(360)]));
check('resolution excluded',trace([slam(100),blank(220),slam(680)]));
check('same move next wind',trace([slam(100),blank(220),slam(800)],
  [wind(100),resolved(680),wind(800),resolved(1380)]));
check('pending excluded',trace(gap,[wind(100)]),[],1);
check('parry without damage',trace([sweep(100),blank(340),sweep(440)],
  [wind(100,'other','Sweep'),{...incoming(680,'other',0),result:'parry'},
   resolved(680,'other','Sweep','parry')]),
  [{...mark(340,440),source:'other',move:'Sweep',result:'parry'}]);
for(const [name,combat] of [
  ['orphan resolution',[resolved(680)]],
  ['overlapping winds',[wind(100),wind(220),resolved(680)]],
  ['wrong move',[wind(100),resolved(680,'target','Sweep')]],
  ['unrelated hit',[wind(100),incoming(680,'other',8),resolved(680,'target','Slam','hit')]],
  ['contradictory incoming',[wind(100),incoming(680,'target',8),resolved(680)]],
  ['duplicate incoming',[wind(100),incoming(680,'target',0),incoming(680,'target',0),resolved(680)]],
  ['missing hit log',[wind(100),resolved(680,'target','Slam','hit')]],
  ['missing parry log',[wind(100,'other','Sweep'),resolved(680,'other','Sweep','parry')]]
]){
  const labels=name==='missing parry log'?[sweep(100),blank(220),sweep(660)]:gap;
  assert.throws(()=>analyze(trace(labels,combat)),name);
  cases++;
}
const label=slam(100).text;
const staying='Ahead · Slam · Stay clear';
const swapped=analyze(trace([slam(100),slam(200,'other'),slam(400)])).returns[0];
assert.deepEqual([swapped.beforeText,swapped.backText,swapped.textChanged],[label,label,false]);
const outside=analyze(trace([slam(100),blank(200),slam(400,'target',staying)])).returns[0];
assert.deepEqual([outside.beforeText,outside.backText,outside.textChanged],[label,staying,true]);
cases+=2;
check('continuous warning with changed advice',trace([slam(100),slam(200,'target',staying),slam(400)]));
const stay = ms => slam(ms,'target',staying);
const miss = {source:'target',move:'Slam',wind:100,clear:580,
  dodge:null,dodgeMs:null,contact:680,result:'miss',damage:0};
const hit = [wind(100),incoming(680,'target',12),resolved(680,'target','Slam','hit')];
for(const [name,warnings,combat,expected] of [
  ['one-frame Dodge hit',[slam(100),blank(220),stay(580),slam(660)],hit,
    [{...miss,dodge:660,dodgeMs:20,result:'hit',damage:12}]],
  ['Stay clear through miss',[stay(580),slam(680)],undefined,[miss]],
  ['unknown interrupts clear',[stay(580),slam(620,'unknown'),slam(660)],undefined,[]],
  ['same-tick clear flash',[stay(580),slam(580)],undefined,[]],
  ['same-tick Dodge flash',[stay(580),slam(660),stay(660)],undefined,[miss]],
  ['other attacker interrupts',[stay(580),slam(620,'other'),slam(660)],undefined,[]],
  ['new clear span after gap',[stay(580),blank(620),stay(640)],undefined,[{...miss,clear:640}]],
  ['serial changed',[{...stay(580),attackSerial:4},{...slam(640),attackSerial:5}],undefined,[]],
  ['bearing changed',[stay(580),slam(620),slam(640,'target','Right · Slam · Dodge')],undefined,
    [{...miss,dodge:620,dodgeMs:60}]],
  ['back outside',[stay(580),slam(620),stay(660)],undefined,[{...miss,clear:660}]]
]){
  assert.deepEqual(analyze(trace(warnings,combat)).clearFinishes,expected,name);
  cases++;
}
function decisions(warnings,combat,edges){
  const row=trace(warnings,combat);
  row.controls=edges.map(([ms,serial])=>({ms,serial,cmd:'dodge',on:true}));
  row.dodgeDecisions=edges.map(([ms,serial,attackSerial,warningIndex])=>
    ({ms,serial,attackSerial,warningIndex}));
  return row;
}
const first={...slam(100),serial:1,attackSerial:1};
const back={...stay(420),serial:3,attackSerial:3};
const twice=decisions([first,blank(200),back,blank(520)],
  [wind(100),{ms:200,kind:'evade'},resolved(680)],[[200,2,1,1],[520,3,3,3]]);
const attempts=analyze(twice).dodges;
assert.deepEqual(attempts.map(d=>[d.wind,d.attempt,d.text,d.evadeStarted,d.status,d.contact]),
  [[100,1,first.text,true,'resolved',680],[100,2,back.text,false,'resolved',680]]);
assert(!Object.hasOwn(analyze(trace([])),'dodges'));
assert.deepEqual(analyze(decisions([],[],[])).dodges,[]);
cases+=3;
for(const [name,warnings,combat,ms,status] of [
  ['pending',[first],[wind(100)],200,'pending'],
  ['at contact',[first],undefined,680,'unmatched'],
  ['wrong actor',[first],[wind(100,'other')],200,'unmatched'],
  ['wrong move',[first],[wind(100,'target','Sweep')],200,'unmatched'],
  ['old label',[first],[wind(100),resolved(680),wind(800)],900,'unmatched'],
  ['unknown',[{...first,source:'unknown'}],undefined,200,'unmatched'],
  ['concurrent',[first],[wind(100,'other'),wind(100),resolved(680)],200,'resolved']
]){
  const [d]=analyze(decisions(warnings,combat,[[ms,1,1,1]])).dodges;
  assert.equal(d.status,status,name);
  cases++;
}
for(const edges of [
  [[200,2,1,1],[520,3,3,1]],[[200,2,1,1],[520,3,3,5]],
  [[200,2,1,1],[520,3,3,2]],[[200,2,1,1],[520,3,1,3]],
  [[200,2,1,3]],[[200,2,1,1.5]],[[1400,3,3,3]]
]){
  assert.throws(()=>analyze(decisions(twice.warnings.slice(1),twice.combat,edges)),assert.AssertionError);
  cases++;
}
assert.throws(()=>analyze({...twice,controls:[]}),/missing Dodge/);
cases++;
const accepted={ms:200,action:'dodge',before:80,after:58,committed:true};
const rejected={ms:520,action:'dodge',before:16.75,after:16.75,committed:false};
const withStamina=attempts=>analyze({...twice,stamina:{attempts}}).dodges;
assert.deepEqual(withStamina([accepted,{ms:200,action:'strike'},rejected]).map(d=>d.stamina),[
  {before:80,after:58,spent:22,committed:true},
  {before:16.75,after:16.75,spent:0,committed:false}
]);
assert.equal(withStamina([accepted])[1].stamina,null);
assert(!Object.hasOwn(attempts[0],'stamina'));
cases+=3;
for(const invalid of [[accepted,accepted],[accepted,{...rejected,ms:530}],
  [{...accepted,after:80}],[accepted,{...rejected,after:10}],[{...accepted,committed:false}],
  [{...rejected,after:NaN}],[{...accepted,after:-1}],[{...accepted,after:81}]]){
  assert.throws(()=>withStamina(invalid),/inconsistent Dodge stamina/);
  cases++;
}
assert.throws(()=>withStamina([rejected]),/missing Dodge stamina/);
cases++;
const point=(ms,x,y=0)=>({ms,move:'Slam',seconds:.1,player:[x,0],attacker:[y,0],
  distance:Math.abs(x-y),aim:Math.PI/2,offset:0,sight:true});
const gapRow={...trace([slam(100),blank(200),slam(240)]),
  windPath:[point(200,4),point(220,5),point(240,4,1)]};
assert.deepEqual(analyze(gapRow).returns[0].movement,{lostDistance:4,peakDistance:5,
  peakMs:220,backDistance:3,playerTravel:2,attackerTravel:1,maxAimError:0,clearSight:true});
const stationary=[point(200,2),{...point(220,2),aim:Math.PI/2+.7,offset:-.7,sight:false},point(240,2)];
const still=analyze({...gapRow,windPath:stationary}).returns[0].movement;
assert.equal(still.playerTravel,0);
assert.equal(still.maxAimError,.7);
assert.equal(still.clearSight,false);
assert(!Object.hasOwn(analyze({...gapRow,combat:[wind(100,'other'),resolved(680,'other')],
  warnings:[blank(0),slam(100,'other'),blank(200),slam(240,'other')]}).returns[0],'movement'));
cases+=3;
for(const windPath of [[],stationary.slice(1),stationary.slice(0,2),[stationary[0],stationary[2]],
  [stationary[0],...stationary],...[{distance:7},{seconds:'1'},{seconds:Infinity},{offset:99},{offset:.1},{aim:NaN},{move:'Sweep'},{player:[NaN,0]}].map(change=>
    [stationary[0],{...stationary[1],...change},stationary[2]])]){
  assert.throws(()=>analyze({...gapRow,windPath}),/return path/);
  cases++;
}
const opening=(ms,active)=>({ms,active});
const step=(ms,ready,shown)=>({ms,phase:'step',window:1,aim:'target',ready,shown});
const counterTrace={...trace([],[]),end:{ms:320},openings:[
  opening(0,false),opening(100,true),opening(120,true),opening(120,true),
  opening(180,false),opening(300,true)
],counterPath:[step(100,true,false),step(120,true,true),{phase:'strike',ms:120},
  step(140,false,true),step(160,false,false),{phase:'due',ms:180},
  step(300,false,false),step(320,false,false)]};
assert.deepEqual(analyze(counterTrace).counterWindows,[
  {startMs:100,endMs:180,steps:4,firstReadyMs:100,firstShownMs:120,firstBothMs:120,
    both:1,readyOnly:1,shownOnly:1,neither:1},
  {startMs:300,endMs:null,steps:2,firstReadyMs:null,firstShownMs:null,firstBothMs:null,
    both:0,readyOnly:0,shownOnly:0,neither:2}
]);
assert(!Object.hasOwn(analyze(trace([])),'counterWindows'));
assert.deepEqual(analyze({...trace([]),openings:[opening(0,false)],counterPath:[]}).counterWindows,[]);
cases+=3;
const path=counterTrace.counterPath;
for(const counterPath of [[],path.slice(1),path.slice(0,-1),[path[0],...path],
  [...path.slice(0,3),...path.slice(4)],[step(80,true,true),...path],
  ...[{aim:'other'},{window:0},{window:1.6001},{ready:1},{shown:null},{phase:'render'},{ms:110}].map(
    update=>[{...path[0],...update},...path.slice(1)])]){
  assert.throws(()=>analyze({...counterTrace,counterPath}),assert.AssertionError);
  cases++;
}
console.log('PASS',cases,'warning return cases');
