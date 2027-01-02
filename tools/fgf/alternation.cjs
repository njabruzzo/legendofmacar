// Offline comparison of visible-name decisions and meter-only alternation.
'use strict';
const assert=require('node:assert/strict');
const {checkControls,defenseReport,commitmentReport,gripReport}=require('./matrix.cjs');
const policies=['aligned','alternateBlock','alternateDodge'];

function responses(row,clocks=new Map()){
  const {policy,cues,controls,frameMs,end,defenseMs=400}=row;
  const attacks=[];
  let previous=0;
  for(const [i,c] of cues.entries()){
    assert(c.serial===i+1&&Number.isInteger(c.ms)&&c.ms>=previous&&c.ms<=end.ms&&
      c.ms%frameMs===0&&Number.isInteger(c.attackSerial),'invalid cue');
    previous=c.ms;
    const last=cues[i-1];
    if(c.attackSerial===(last?.attackSerial??0)){
      assert.equal(c.cue,last?.cue??'','opening changed defense');
      continue;
    }
    assert.equal(c.attackSerial,(last?.attackSerial??0)+1,'missing cue');
    if(attacks.length&&attacks.at(-1).until===end.ms)attacks.at(-1).until=c.ms;
    if(c.cue!=='Attack')continue;
    const move=c.text.match(/\b(Sweep|Slam)\b/)?.[1];
    assert(move&&Number.isFinite(c.meter)&&c.meter>0,'expected named attack and visible meter');
    const guard=policy==='aligned'?move==='Sweep':
      (attacks.length%2===0)===(policy==='alternateBlock');
    const dueMs=Math.max(c.ms,(clocks.get(c.attackSerial)??c.ms)+defenseMs);
    attacks.push({dueMs,ms:c.ms,text:c.text,serial:c.attackSerial,move,cmd:guard?'guard':'dodge',until:end.ms});
  }
  const presses=controls.filter(e=>e.on&&(e.cmd==='guard'||e.cmd==='dodge'));
  // A press can hide its own warning in the same frame. The control
  // still carries the serial of the cue seen before that press.
  for(const e of presses){
    const cue=cues[e.serial-1],next=cues[e.serial];
    assert(cue&&cue.ms<=e.ms&&(!next||next.ms>=e.ms),'stale or future cue');
  }
  const due=attacks.filter(a=>a.dueMs<a.until||
    (a.dueMs===a.until&&presses.some(e=>e.ms===a.until&&
      cues[e.serial-1]?.attackSerial===a.serial)));
  assert.deepEqual(presses.map(e=>[e.ms,e.cmd,cues[e.serial-1]?.attackSerial]),
    due.map(a=>[a.dueMs,a.cmd,a.serial]),'defense timing or policy mismatch');
  const attempts=row.stamina.attempts.filter(a=>a.action==='dodge');
  assert(attempts.every(a=>typeof a.committed==='boolean'),'missing dodge result');
  assert.deepEqual(attempts.map(a=>a.ms),presses.filter(e=>e.cmd==='dodge').map(e=>e.ms));
  assert.deepEqual(attempts.filter(a=>a.committed).map(a=>a.ms),
    row.combat.filter(e=>e.kind==='evade').map(e=>e.ms),'dodge acceptance mismatch');
  assert(attacks.length,'missing attack cues');
  return {first:[attacks[0].ms,attacks[0].text,due[0]?.ms??null,presses[0]?.ms??null],
    onsets:attacks.length,
    canceled:attacks.length-due.length,pressed:due.length,
    matched:due.filter(a=>(a.cmd==='guard')===(a.move==='Sweep')).length,
    rejectedDodges:attempts.filter(a=>!a.committed).length};
}

function recoveryTimes(outcome,hits,openings){
  const lastHit=hits.findLast(h=>h.result==='hit');
  const winning=openings.find(o=>o.hitMs!==null);
  // Only attribute recovery when the winning opening follows the last hit.
  return outcome==='kill'&&winning&&lastHit&&lastHit.ms<winning.ms?
    {hitMs:lastHit.ms,openMs:winning.ms,counterHitMs:winning.hitMs}:null;
}

function winPath(row,openings){
  if(row.outcome!=='kill')return null;
  const first=openings[0];
  const firstCounter=first?.hitMs===row.end.ms&&first.attempts===1;
  const contacts=row.stamina.contacts;
  const allDefended=contacts.length>=2&&contacts.every(c=>
    c.move==='Sweep'?['block','parry'].includes(c.result):c.move==='Slam'&&c.result==='dodge');
  const twoMoves=allDefended&&contacts.length===2&&contacts[0].move!==contacts[1].move;
  return {firstCounter,allDefended,twoDefenseWin:firstCounter&&twoMoves,
    damageFree:!row.combat.some(e=>e.kind==='incoming'&&e.taken>0)};
}

function summarize(row,clocks){
  const {end,outcome,combat,stamina,frameMs}=row;
  assert(Number.isInteger(end.ms)&&end.ms>0&&end.ms<=30000&&end.ms%frameMs===0&&
    Number.isFinite(end.hp)&&Number.isFinite(end.foeHp)&&end.foeHp>=0);
  assert.equal(outcome,end.hp<=0?'death':end.foeHp===0?'kill':'timeout');
  if(outcome==='timeout')assert.equal(end.ms,30000,'early timeout');
  const otherKills=end.kills-Number(end.foeHp===0);
  assert(Number.isInteger(end.kills)&&(otherKills===0||(row.fixture==='room'&&otherKills===1))&&
    row.followTarget.cleared===(end.foeHp===0),'inconsistent kills or clear flag');
  let last=0;
  for(const e of combat){
    assert(Number.isInteger(e.ms)&&e.ms>=last&&e.ms<=end.ms&&e.ms%frameMs===0,'invalid combat time');
    if(e.kind==='incoming'&&e.source==='target'&&e.result==='hit')
      assert(e.taken>0,'missing hit damage');
    last=e.ms;
  }
  checkControls(row);
  const decisions=responses(row,clocks);
  for(const r of row.resolutions){
    assert(['hit','miss','guard','pending','cancel'].includes(r.result),'invalid strike');
    if(r.result!=='hit')assert.equal(r.damage,0);
    if(r.result==='pending')assert(outcome==='timeout'&&r.ms===end.ms,'unexpected pending strike');
    else if(r.result!=='cancel')assert.equal(r.ms-r.startMs,200,'invalid impact time');
  }
  const defense=defenseReport(row);
  const commitments=commitmentReport(combat);
  const loss={markedHit:0,markedBlock:0,other:0};
  for(const e of combat.filter(e=>e.kind==='incoming')){
    assert(Number.isFinite(e.taken)&&e.taken>=0,'invalid incoming damage');
    if(e.source==='other'){
      assert(row.fixture==='room','unexpected solo attacker');
      loss.other+=e.taken;
    }else{
      assert.equal(e.source,'target','unknown attacker');
      if(e.result==='hit')loss.markedHit+=e.taken;
      else if(e.result==='block')loss.markedBlock+=e.taken;
      else assert.equal(e.taken,0,'unclassified marked damage');
    }
  }
  const hits=combat.filter(e=>e.kind==='incoming'&&e.source==='target');
  let resets=0,credited=false;
  for(const c of stamina.contacts){
    if(credited&&!c.sweep&&!c.slam&&!c.window)resets++;
    credited=c.sweep||c.slam;
  }
  // Report the primary HUD sequence alongside the first marked contact.
  // Other actors can occupy the meter, so do not assign cues by move name.
  const impact=stamina.contacts[0];
  const firstImpact=impact?{ms:impact.ms,move:impact.move,result:impact.result,
    warnings:row.cues.filter(c=>c.ms<impact.ms&&c.cue==='Attack')
      .map(c=>({ms:c.ms,text:c.text,leadMs:impact.ms-c.ms}))}:null;
  const recovery=recoveryTimes(outcome,hits,defense.openings);
  return {outcome,ms:end.ms,hp:end.hp,loss,winPath:winPath(row,defense.openings),recovery,afterHits:defense.afterHits,grip:gripReport(row,defense),firstImpact,...decisions,resets,openings:defense.openings.length,
    markedHits:hits.filter(h=>h.result==='hit'&&h.taken>0).length,
    moves:commitments.moves};
}

function compare(rows,seeds){
  assert(seeds.length&&new Set(seeds).size===seeds.length&&seeds.every(s=>
    Number.isInteger(s)&&s>=0&&s<=0xffffffff),'expected unique unsigned seeds');
  const groups=new Map(),totals={};
  for(const seed of seeds)for(const fixture of ['solo','room'])for(const input of ['keyboard','touch'])
    groups.set([seed,fixture,input].join('/'),{});
  const {sha256,frameMs,defenseMs=400}=rows[0]??{};
  assert(/^[0-9a-f]{64}$/.test(sha256)&&[10,20,50].includes(frameMs),'invalid build or step');
  const counts=()=>({kill:0,death:0,timeout:0,winsAfterHit:0,firstImpactHits:0});
  for(const p of policies)totals[p]={solo:counts(),room:counts()};
  const fields='seed fixture input policy frameMs sha256 controls cues combat checkpoint end outcome stamina followTarget resolutions rolls sprint'.split(' ');
  assert(Number.isInteger(defenseMs)&&defenseMs>0&&defenseMs<=1000&&defenseMs%frameMs===0,
    'invalid delay');
  if(Object.hasOwn(rows[0],'defenseMs'))fields.push('defenseMs');
  if(Object.hasOwn(rows[0],'grips'))fields.push('grips','reduced');
  fields.sort();
  for(const row of rows){
    const {seed,fixture,input,policy}=row;
    const group=groups.get([seed,fixture,input].join('/'));
    assert(seeds.includes(seed)&&group&&policies.includes(policy)&&!group[policy],'duplicate or unexpected row');
    assert.deepEqual(Object.keys(row).sort(),fields,'unexpected options or missing telemetry');
    assert(row.sha256===sha256&&row.frameMs===frameMs&&row.sprint===true&&
      typeof row.followTarget?.cleared==='boolean'&&Array.isArray(row.rolls),'mixed recording settings');
    assert.equal(row.defenseMs,rows[0].defenseMs,'mixed response delays');
    assert.equal(row.reduced,rows[0].reduced,'mixed motion settings');
    const trial=group[policy]=summarize(row);
    const bucket=totals[policy][fixture];
    bucket[trial.outcome]++;
    if(trial.firstImpact?.result==='hit')bucket.firstImpactHits++;
    if(trial.outcome==='kill'&&trial.markedHits)bucket.winsAfterHit++;
  }
  for(const [key,group] of groups){
    assert.equal(Object.keys(group).length,3,'incomplete '+key);
    for(const policy of policies.slice(1))
      assert.deepEqual(group[policy].first,group.aligned.first,'unmatched first response '+key);
  }
  return {sha256,frameMs,defenseMs,totals,groups:Object.fromEntries(groups)};
}

module.exports={compare,responses,summarize,recoveryTimes,winPath};
if(require.main===module){
  const seeds=process.argv.slice(2).map(s=>{
    assert(/^(0|[1-9]\d*)$/.test(s),'expected decimal seed');
    return Number(s);
  });
  const lines=require('node:readline').createInterface({input:process.stdin,crlfDelay:Infinity});
  const rows=[];
  lines.on('line',line=>rows.push(JSON.parse(line)));
  lines.on('close',()=>console.log(JSON.stringify(compare(rows,seeds))));
}
