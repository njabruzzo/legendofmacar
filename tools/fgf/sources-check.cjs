'use strict';
const assert=require('node:assert/strict');
const {trace,exposure}=require('./sources.cjs');

const combat=[
  {ms:100,source:'target',kind:'wind',move:'Sweep'},
  {ms:600,source:'target',kind:'resolved',move:'Sweep',result:'hit'}
];
const text='Ahead · Sweep · Block';
const cue={ms:0,serial:1,attackSerial:1,text};
const row={combat,fixture:'room',frameMs:20,end:{ms:600},
  cues:[cue,{...cue,ms:200,serial:2,opening:'Guard open · Counter'},
    {serial:3,attackSerial:2,ms:400,text:''}],
  warnings:[{...cue,source:'other'},
    {...cue,ms:160,source:'unknown'},
    {...cue,ms:200,source:'target'},
    {ms:400,serial:3,attackSerial:2,text:'',source:null},
    {...cue,ms:600,serial:4,attackSerial:3,source:'target'}],
  controls:[{cmd:'guard',on:true,serial:2,ms:400}],
  decisions:[{cmd:'guard',serial:2,ms:400,onsetIndex:0,pressIndex:2}]
};
row.cues.push({...cue,ms:600,serial:4,attackSerial:3});
const report=trace(row);
assert.deepEqual(report.responses,[{ms:400,cmd:'guard',onset:'other',press:'target',
  onsetMove:'Sweep',pressMove:'Sweep'}]);
assert.deepEqual(report.firstWind,{move:'Sweep',result:'hit',leadMs:400,
  duration:{other:60,unknown:40,target:200,blank:200}});
const stale=row.warnings.map(w=>w.source==='target'?{...w,text:'Ahead · Slam · Dodge'}:w);
assert.equal(exposure(combat,stale).duration.unknown,240);
const overwritten=row.warnings.map((w,i)=>i===2?{...w,ms:400}:w);
assert.equal(exposure(combat,overwritten).leadMs,null);
assert.equal(exposure(combat.slice(0,1),row.warnings),null);
for(const patch of [{pressIndex:1},{onsetIndex:2},{pressIndex:3},{cmd:'dodge'}])
  assert.throws(()=>trace({...row,decisions:[{...row.decisions[0],...patch}]}));
assert.throws(()=>trace({...row,fixture:'solo'}));
assert.throws(()=>trace({...row,decisions:[]}));
console.log('Primary warning attribution checks passed');
