// Compare paired controllers with identical secondary HUD observations.
'use strict';
const assert=require('node:assert/strict');
const {isDeepStrictEqual:equal}=require('node:util');
const {summarize}=require('./alternation.cjs');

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
  if(matched){
    for(const seed of seeds)for(const fixture of ['solo','room'])for(const input of ['keyboard','touch']){
      const reference=results[id(seed,fixture,input,'aligned')];
      for(const policy of policies.slice(1)){
        const trial=results[id(seed,fixture,input,policy)];
        for(const mode of ['control','early'])
          assert.deepEqual(trial[mode].first,reference[mode].first,'unmatched first response');
      }
    }
  }
  return {sha256,frameMs,results};
}
module.exports={promotions,pair,report};
if(require.main===module){
  const rows=[];
  const lines=require('node:readline').createInterface({input:process.stdin,crlfDelay:Infinity});
  lines.on('line',line=>rows.push(JSON.parse(line)));
  lines.on('close',()=>console.log(JSON.stringify(report(rows,process.argv.slice(2).map(s=>{
    assert(/^(0|[1-9]\d*)$/.test(s),'expected decimal seed');
    return Number(s);
  })))));
}
