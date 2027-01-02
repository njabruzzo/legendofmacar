// Pair passive primary warning observations with the same run without logging.
'use strict';
const assert=require('node:assert/strict');
const {compare}=require('./alternation.cjs');
const move=text=>text.match(/\b(Sweep|Slam)\b/)?.[1];

// The last sample at a given time owns the following interval. Exclude
// the contact frame, even if the HUD finally shows the marked attacker.
function exposure(combat,warnings){
  const wind=combat.find(e=>e.source==='target'&&e.kind==='wind');
  const end=combat.find(e=>e.source==='target'&&e.kind==='resolved');
  if(!wind||!end)return null;
  const duration={target:0,other:0,unknown:0,blank:0};
  let leadMs=null;
  for(const [i,w] of warnings.entries()){
    const start=Math.max(wind.ms,w.ms);
    const stop=Math.min(end.ms,warnings[i+1]?.ms??end.ms);
    if(stop<=start)continue;
    const source=w.source==='target'&&move(w.text)!==wind.move?'unknown':w.source??'blank';
    duration[source]+=stop-start;
    if(source==='target')leadMs??=end.ms-start;
  }
  assert.equal(Object.values(duration).reduce((a,b)=>a+b,0),end.ms-wind.ms);
  return {move:wind.move,result:end.result,leadMs,duration};
}

function trace(row){
  const {warnings,decisions,cues,controls,fixture,combat}=row;
  assert.equal(warnings[0]?.ms,0,'missing initial warning sample');
  for(const [i,w] of warnings.entries()){
    assert(Number.isInteger(w.ms)&&w.ms%row.frameMs===0&&w.ms>=(warnings[i-1]?.ms??0)&&
      w.ms<=row.end.ms&&typeof w.text==='string','invalid warning sample');
    assert(move(w.text)?['target','other','unknown'].includes(w.source):w.source===null,
      'invalid warning source');
    assert(fixture==='room'||w.source!=='other','unexpected solo flanker');
    assert(Number.isInteger(w.serial)&&w.serial>=(warnings[i-1]?.serial??0)&&w.serial<=cues.length&&
      w.attackSerial===(cues[w.serial-1]?.attackSerial??0),'invalid warning serial');
  }
  const presses=controls.filter(e=>e.on&&['guard','dodge'].includes(e.cmd));
  assert.deepEqual(decisions.map(d=>[d.ms,d.serial,d.cmd]),presses.map(e=>[e.ms,e.serial,e.cmd]),
    'unpaired defense');
  const responses=decisions.map(({ms,serial,cmd,onsetIndex,pressIndex})=>{
    const attack=cues[serial-1].attackSerial;
    const onset=cues.find(c=>c.attackSerial===attack);
    const a=warnings[onsetIndex],b=warnings[pressIndex],next=warnings[pressIndex+1];
    assert(Number.isInteger(onsetIndex)&&Number.isInteger(pressIndex)&&onsetIndex<=pressIndex&&
      a?.serial===onset.serial&&a.ms===onset.ms&&a.text===onset.text&&a.source&&
      b?.attackSerial===attack&&b.serial<=serial&&b.ms<=ms&&b.source&&
      (!next||next.ms>=ms),'invalid warning reference');
    return {ms,cmd,onset:a.source,press:b.source,onsetMove:move(a.text),pressMove:move(b.text)};
  });
  return {firstWind:exposure(combat,warnings),responses};
}

function audit(rows,seeds){
  const key=r=>[r.seed,r.fixture,r.input,r.policy].join('/');
  const controls=rows.filter(r=>!Object.hasOwn(r,'warnings'));
  const {sha256,totals}=compare(controls,seeds);
  const pending=new Map(controls.map(r=>[key(r),r]));
  const trials={};
  for(const row of rows){
    if(!Object.hasOwn(row,'warnings'))continue;
    const {warnings,decisions,...shared}=row;
    const id=key(row);
    assert.deepEqual(shared,pending.get(id),'unmatched or changed recording '+id);
    pending.delete(id);
    trials[id]=trace(row);
  }
  assert.equal(pending.size,0,'missing source recordings');
  return {sha256,totals,trials};
}

module.exports={audit,trace,exposure};
if(require.main===module){
  const seeds=process.argv.slice(2).map(s=>{
    assert(/^(0|[1-9]\d*)$/.test(s),'expected decimal seed');
    return Number(s);
  });
  const lines=require('node:readline').createInterface({input:process.stdin,crlfDelay:Infinity});
  const rows=[];
  lines.on('line',line=>rows.push(JSON.parse(line)));
  lines.on('close',()=>console.log(JSON.stringify(audit(rows,seeds))));
}
