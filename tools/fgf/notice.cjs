// Compare paired controllers with identical secondary HUD observations.
'use strict';
const assert=require('node:assert/strict');
const {isDeepStrictEqual:equal}=require('node:util');
const {summarize}=require('./alternation.cjs');
const {commitmentReport}=require('./matrix.cjs');

// Describe the shared fight only. A later move can depend on the first
// differing input. Count a wind already underway, even without a result.
function sharedWinds(row,pressMs=null){
  const end=pressMs??row.end.ms;
  const observed=e=>pressMs===null||e.ms<pressMs;
  const combat=row.combat.filter(observed);
  const {firstWindMs,moves,gapsMs,repeats,pending}=commitmentReport(combat);
  const secondary=row.followTarget.secondary;
  assert(Array.isArray(secondary)&&secondary.length===row.end.kills-Number(row.end.foeHp===0)&&
    secondary.every(e=>Number.isInteger(e.ms)&&e.ms>=0&&e.ms<=row.end.ms&&e.ms%row.frameMs===0),
    'invalid flanker death history');
  const deaths=secondary.filter(observed);
  assert(deaths.length<=1&&(!deaths.length||row.fixture==='room'),'invalid flanker death');
  const death=deaths[0]?.ms??null;
  const marked=[],flank=[];
  for(const {kind,source,move,ms} of combat){
    if(kind!=='wind'&&kind!=='resolved')continue;
    if(source==='other'){
      assert(row.fixture==='room'&&(death===null||ms<=death),'unexpected flanker');
    }
    const spans=source==='target'?marked:flank;
    const prev=spans.at(-1);
    if(kind==='wind'){
      assert(!prev||prev.resolved,'overlapping winds from one actor');
      spans.push({move,start:ms,stop:source==='other'?death??end:end,resolved:false});
    }else{
      assert(prev&&!prev.resolved&&prev.move===move&&prev.start<ms,'unmatched wind');
      prev.stop=ms;
      prev.resolved=true;
    }
  }
  const overlapMs=marked.map(m=>flank.reduce((total,f)=>
    total+Math.max(0,Math.min(m.stop,f.stop)-Math.max(m.start,f.start)),0));
  return {pressMs,endMs:end,firstWindMs,moves,gapsMs,repeats,transitions:Math.max(0,moves.length-1),
    pending,flankerWinds:flank.length,overlapMs};
}

function key(label){
  const m=label.match(/^(Ahead|Front right|Right|Rear right|Behind|Rear left|Left|Front left) · (Sweep|Slam) · (Block|Dodge|Parry|Step clear)$/);
  if(!m||m[2]==='Slam'&&!['Dodge','Step clear'].includes(m[3]))return null;
  return m[1]+' · '+m[2];
}

function promotions(row){
  const times=new Map();
  let active=null,last=0;
  for(const s of row.noticeMeters){
    assert(Number.isInteger(s.ms)&&s.ms>=last&&s.ms%row.frameMs===0&&s.ms<=row.end.ms,
      'invalid notice time');
    last=s.ms;
    for(const width of [s.bar,s.meter])if(width!==null)
      assert(Number.isInteger(width)&&width>=0&&width<=100,'invalid meter width');
    // Meter-only trials must reproduce the same times under any relabeling.
    const name=row.meterHandoff?!!s.label:s.label.startsWith('Chapel · ')?key(s.label.slice(9)):null;
    const prev=active;
    active=null;
    let start=s.ms;
    if(name&&Number.isFinite(s.bar)){
      if(prev?.name===name&&s.bar>=prev.bar)start=prev.start;
      active={name,start,bar:s.bar,ms:s.ms};
    }else if(prev&&!s.label&&(row.meterHandoff||key(s.text)===prev.name)&&Number.isFinite(s.meter)&&s.meter>=prev.bar){
      const cue=row.cues.find((c,i)=>c.ms===s.ms&&c.cue==='Attack'&&(row.meterHandoff||c.text===s.text)&&
        c.meter===s.meter&&row.cues[i-1]?.attackSerial!==c.attackSerial);
      if(cue){
        start=prev.start;
        times.set(cue.attackSerial,start);
      }
    }
    if(prev)assert(s.ms===prev.ms||s.ms===prev.ms+row.frameMs,'gap in secondary meter');
    assert.equal(s.start,start,'secondary continuity mismatch');
    assert.equal(s.applied,row.secondaryResponse&&!active?start:s.ms,'wrong response clock');
  }
  return times;
}

function pair(primary,secondary){
  assert(primary.policy===secondary.policy&&primary.meterHandoff===secondary.meterHandoff&&
    primary.secondaryResponse===false&&secondary.secondaryResponse===true,'incompatible notice pair');
  const A=promotions(primary),B=promotions(secondary);
  const control=summarize(primary),early=summarize(secondary,B);
  const history=(r,until)=>r.noticeMeters.filter(s=>s.ms<=until).map(({applied,...rest})=>rest);
  const first=secondary.controls.findIndex((e,i)=>!equal(e,primary.controls[i]));
  let changed=null;
  if(first===-1){
    assert.deepEqual(primary.controls,secondary.controls);
    assert.deepEqual(primary.combat,secondary.combat);
    assert.deepEqual(history(primary,Infinity),history(secondary,Infinity),'different visible history');
    assert.deepEqual(primary.end,secondary.end);
    assert.deepEqual(primary.cues,secondary.cues);
  }else{
    const t=secondary.controls[first].ms;
    assert((primary.controls[first]?.ms??Infinity)>t,'unexpected earlier primary action');
    // A forward release can precede the new defense in the same frame.
    const press=secondary.controls.slice(first).find(e=>e.ms===t&&e.on);
    assert(press&&['guard','dodge'].includes(press.cmd),'missing advanced defense');
    assert(secondary.controls.slice(first,secondary.controls.indexOf(press)).every(e=>
      e.ms===t&&e.cmd==='forward'&&!e.on),'unexpected action before defense');
    const serial=secondary.cues[press.serial-1].attackSerial;
    const cue=secondary.cues.find(c=>c.attackSerial===serial);
    const start=B.get(serial);
    assert.equal(A.get(serial),start,'different secondary onset');
    assert(start<cue.ms&&t<cue.ms+400,'not an earlier response');
    assert.deepEqual(primary.cues.slice(0,press.serial),secondary.cues.slice(0,press.serial));
    // Exclude consequences of the press at t, but always include the
    // promotion itself even if its reaction deadline already passed.
    const until=Math.max(cue.ms,t-primary.frameMs);
    assert.deepEqual(history(primary,until),history(secondary,until),'different visible history');
    assert.deepEqual(primary.combat.filter(e=>e.ms<t),secondary.combat.filter(e=>e.ms<t),
      'different combat before press');
    changed={text:cue.text,noticedMs:start,primaryMs:cue.ms,pressMs:t,primaryDueMs:cue.ms+400};
  }
  return {changed,control,early};
}

// Both policies see the same meters. Their first different input must
// be a defense choice, before that choice can change later combat.
function compareControls(aligned,alternate){
  let sharedPresses=0,i=0;
  for(;i<aligned.controls.length&&equal(aligned.controls[i],alternate.controls[i]);i++){
    const e=aligned.controls[i];
    if(e.on&&['guard','dodge'].includes(e.cmd))sharedPresses++;
  }
  const a=aligned.controls[i],b=alternate.controls[i];
  if(!a&&!b){
    const {policy,...left}=aligned;
    const {policy:other,...right}=alternate;
    assert.deepEqual(left,right,'identical controls produced different recordings');
    return {sharedPresses,difference:null};
  }
  assert(a&&b&&a.on&&b.on&&a.ms===b.ms&&a.serial===b.serial&&
    ((a.cmd==='guard'&&b.cmd==='dodge')||(a.cmd==='dodge'&&b.cmd==='guard')),'unexpected first control difference');
  const cue=aligned.cues[a.serial-1];
  assert(cue?.cue==='Attack'&&cue.ms<=a.ms,'missing pre-press cue');
  assert.deepEqual(aligned.cues.slice(0,a.serial),alternate.cues.slice(0,b.serial),
    'different cues before defense');
  // A dodge can immediately cause an evade and hide the warning. Only
  // cue serials distinguish the two sides of the same input frame.
  const before=events=>events.filter(e=>e.ms<a.ms);
  for(const field of ['combat','noticeMeters','warnings','resolutions','rolls'])
    assert.deepEqual(before(aligned[field]),before(alternate[field]),'different prior '+field);
  for(const field of ['contacts','attempts'])
    assert.deepEqual(before(aligned.stamina[field]),before(alternate.stamina[field]),
      'different prior '+field);
  return {sharedPresses,difference:{ms:a.ms,serial:a.serial,cueText:cue.text,
    aligned:a.cmd,alternate:b.cmd}};
}

// Resolve the warning observed immediately before the first different
// press. The roll itself can replace that warning at the same timestamp.
function choiceImpact(aligned,alternate,difference){
  if(!difference)return null;
  const {ms,serial}=difference;
  const dodge=difference.aligned==='dodge'?aligned:alternate;
  const decision=dodge.dodgeDecisions.find(d=>d.ms===ms&&d.serial===serial);
  const i=decision?.warningIndex,w=dodge.warnings[i];
  assert(Number.isInteger(i)&&i>=0&&w&&w.ms<=ms&&w.serial<=serial&&
    w.attackSerial===decision.attackSerial&&w.attackSerial===dodge.cues[serial-1].attackSerial&&
    (!dodge.warnings[i+1]||dodge.warnings[i+1].ms>=ms),'invalid pre-dodge warning');
  assert.deepEqual(aligned.warnings.slice(0,i+1),alternate.warnings.slice(0,i+1),
    'different pre-press warnings');
  const attempt=dodge.stamina.attempts.find(e=>e.action==='dodge'&&e.ms===ms);
  assert(typeof attempt?.committed==='boolean','missing dodge attempt');
  const source=w.source,move=w.text.match(/\b(Sweep|Slam)\b/)?.[1];
  const base={source,move,dodgeStarted:attempt.committed};
  if(source==='unknown'||!move)return {...base,status:'unknown'};
  assert(source==='target'||(source==='other'&&aligned.fixture==='room'),'invalid attack source');
  const relevant=e=>e.source===source&&(e.kind==='wind'||e.kind==='resolved');
  const wind=aligned.combat.findLast(e=>relevant(e)&&e.ms<ms);
  if(wind?.kind!=='wind'||wind.move!==move||wind.ms>w.ms||
    [aligned,alternate].some(row=>row.combat.some(e=>relevant(e)&&e.ms===ms)))
    return {...base,status:'outsideWind'};
  // Never continue to a later swing, including another of the same type.
  function impact(row){
    const event=row.combat.find(e=>relevant(e)&&e.ms>ms);
    if(!event)return null;
    assert(event.kind==='resolved'&&event.move===move,'unmatched attack resolution');
    // Disengagement can end a flanker wind without a contact outcome.
    if(typeof event.result!=='string'||!event.result.length)return null;
    const hits=row.combat.filter(e=>e.kind==='incoming'&&e.source===source&&e.ms===event.ms);
    assert(hits.length<=1&&hits.every(e=>e.result===event.result&&
      Number.isFinite(e.taken)&&e.taken>=0),'inconsistent incoming damage');
    if(['hit','block','parry'].includes(event.result))assert.equal(hits.length,1,'missing incoming damage');
    const intervening=e=>e.ms>=ms&&e.ms<event.ms;
    const press=row.controls.findIndex(e=>e.ms===ms&&e.serial===serial&&e.on&&
      (e.cmd==='guard'||e.cmd==='dodge'));
    assert(press>=0,'missing defense press');
    return {ms:event.ms,result:event.result,taken:hits[0]?.taken??0,
      laterInput:row.controls.slice(press+1).some(e=>intervening(e)&&(e.on||e.cmd!=='dodge')),
      otherResolution:row.combat.some(e=>e.kind==='resolved'&&e.source!==source&&
        e.ms>=ms&&e.ms<=event.ms)};
  }
  const a=impact(aligned),b=impact(alternate);
  return {...base,windMs:wind.ms,status:a&&b?'paired':'unresolved',
    aligned:a,alternate:b,extraDamage:a&&b?b.taken-a.taken:null};
}

function report(rows,seeds){
  assert(seeds.length&&seeds.every(s=>Number.isInteger(s)&&s>=0&&s<=0xffffffff)&&
    new Set(seeds).size===seeds.length,'expected unique seeds');
  const {sha256,frameMs}=rows[0]??{};
  assert(/^[a-f0-9]{64}$/.test(sha256)&&[10,20,50].includes(frameMs));
  const matched=rows[0].meterHandoff===true;
  const policies=matched?['aligned','alternateBlock','alternateDodge']:['aligned'];
  const id=(seed,fixture,input,policy)=>[seed,fixture,input,...(matched?[policy]:[])].join('/');
  const pairs=new Map();
  for(const seed of seeds)for(const fixture of ['solo','room'])for(const input of ['keyboard','touch'])
    for(const policy of policies)pairs.set(id(seed,fixture,input,policy),[]);
  const fields='seed fixture input policy frameMs sha256 controls cues combat checkpoint end outcome stamina followTarget resolutions rolls sprint warnings hints secondaryResponse secondaryTrace noticeMeters dodgeDecisions'.split(' ').sort();
  if(matched){
    assert.equal(frameMs,20,'expected 20 ms meter handoff');
    fields.push('meterHandoff');
    fields.sort();
  }
  for(const r of rows){
    assert.deepEqual(Object.keys(r).sort(),fields,'unexpected options or missing telemetry');
    assert(r.sha256===sha256&&r.frameMs===frameMs&&r.sprint===true&&policies.includes(r.policy)&&(!matched||r.meterHandoff===true)&&
      typeof r.secondaryResponse==='boolean'&&seeds.includes(r.seed),'unexpected recording');
    const group=pairs.get(id(r.seed,r.fixture,r.input,r.policy)),index=Number(r.secondaryResponse);
    assert(group&&!group[index],'duplicate or unexpected recording');
    group[index]=r;
  }
  const results={};
  for(const [id,group] of pairs){
    assert(group[0]&&group[1],'incomplete pair '+id);
    results[id]=pair(...group);
  }
  const comparisons={};
  if(matched){
    for(const seed of seeds)for(const fixture of ['solo','room'])for(const input of ['keyboard','touch']){
      const reference=results[id(seed,fixture,input,'aligned')];
      for(const policy of policies.slice(1)){
        const key=id(seed,fixture,input,policy);
        const baseline=pairs.get(id(seed,fixture,input,'aligned'));
        comparisons[key]={};
        for(const [i,mode] of ['control','early'].entries()){
          assert.deepEqual(results[key][mode].first,reference[mode].first,'unmatched first response');
          const alt=pairs.get(key)[i];
          const comparison=compareControls(baseline[i],alt);
          const pressMs=comparison.difference?.ms??null;
          const winds=sharedWinds(baseline[i],pressMs);
          assert.deepEqual(sharedWinds(alt,pressMs),winds,'unmatched shared winds');
          const impact=choiceImpact(baseline[i],alt,comparison.difference);
          comparisons[key][mode]={...comparison,winds,impact};
        }
      }
    }
  }
  return {sha256,frameMs,results,...(matched?{comparisons}:{})};
}
module.exports={promotions,pair,report,compareControls,sharedWinds,choiceImpact};
if(require.main===module){
  const rows=[];
  const lines=require('node:readline').createInterface({input:process.stdin,crlfDelay:Infinity});
  lines.on('line',line=>rows.push(JSON.parse(line)));
  lines.on('close',()=>console.log(JSON.stringify(report(rows,process.argv.slice(2).map(s=>{
    assert(/^(0|[1-9]\d*)$/.test(s),'expected decimal seed');
    return Number(s);
  })))));
}
