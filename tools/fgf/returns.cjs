// Read visible.cjs full --warnings JSONL on stdin. No controller or game access.
'use strict';
const assert=require('node:assert/strict');

// Match the raw pre-press warning before merging any same-tick HUD changes.
function dodgeReport(row,swings){
  const presses=row.controls.filter(e=>e.cmd==='dodge'&&e.on===true);
  const evades=new Set(row.combat.filter(e=>e.kind==='evade').map(e=>e.ms));
  const stamina=new Map();
  if(row.stamina){
    const times=new Set(presses.map(e=>e.ms));
    for(const {action,ms,before,after,committed} of row.stamina.attempts){
      if(action!=='dodge')continue;
      assert(Number.isSafeInteger(ms)&&ms>=0&&ms<row.end.ms&&times.has(ms)&&!stamina.has(ms)&&
        Number.isFinite(before)&&Number.isFinite(after)&&
        before>=after&&after>=0&&committed===(before>after)&&
        committed===evades.has(ms),'inconsistent Dodge stamina');
      stamina.set(ms,{before,after,spent:before-after,committed});
    }
    for(const ms of evades)assert(stamina.has(ms),'missing Dodge stamina');
  }
  assert.equal(presses.length,row.dodgeDecisions.length,'missing Dodge press or decision');
  let lastIndex=-1,lastMs=-1,lastAttack=-1;
  return row.dodgeDecisions.map(({ms,serial,attackSerial,warningIndex},i)=>{
    assert(Number.isSafeInteger(ms)&&lastMs<ms&&ms<row.end.ms&&
      presses[i].ms===ms&&presses[i].serial===serial,'unmatched Dodge decision');
    const w=row.warnings[warningIndex];
    assert(Number.isSafeInteger(warningIndex)&&warningIndex>lastIndex&&w&&w.ms<=ms&&
      !(row.warnings[warningIndex+1]?.ms<ms),'invalid decision warning index');
    // Secondary opening changes can advance serial without changing the primary warning.
    assert(Number.isSafeInteger(attackSerial)&&attackSerial>lastAttack&&
      w.attackSerial===attackSerial,'inconsistent attack serial');
    lastIndex=warningIndex;
    lastMs=ms;
    lastAttack=attackSerial;
    const move=w.text.match(/ · (Sweep|Slam) · /)?.[1];
    const swing=swings.find(s=>s.source===w.source&&s.move===move&&
      s.wind<=w.ms&&(s.contact===null||ms<s.contact));
    const press={ms,attackSerial,warningIndex,text:w.text,source:w.source,evadeStarted:evades.has(ms)};
    // An input can be ignored before reaching the game's Dodge handler.
    if(row.stamina)press.stamina=stamina.get(ms)??null;
    if(!swing)return {...press,status:'unmatched'};
    const {wind,contact,result}=swing;
    return {...press,status:contact===null?'pending':'resolved',wind,contact,result,
      attempt:++swing.attempts};
  });
}

// Only the marked enemy has a path. Compare the same post-step phase at both ends.
function movement(row,{lost,back,move}){
  const frames=row.windPath.filter(p=>p.ms>=lost&&p.ms<=back);
  assert(Number.isSafeInteger(row.frameMs)&&row.frameMs>0&&frames.length>=2&&
    frames.at(-1).ms===back,'incomplete return path');
  let peak=frames[0],playerTravel=0,attackerTravel=0;
  const span=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  for(const [i,p] of frames.entries()){
    assert(p.ms===lost+i*row.frameMs&&p.move===move&&Number.isFinite(p.seconds)&&p.seconds>0&&
      [p.player,p.attacker].every(v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite))&&
      Number.isFinite(p.distance)&&Math.abs(span(p.player,p.attacker)-p.distance)<1e-8&&
      Number.isFinite(p.aim)&&Number.isFinite(p.offset)&&Math.abs(p.offset)<=Math.PI&&
      typeof p.sight==='boolean','invalid return path');
    const delta=Math.atan2(p.player[0]-p.attacker[0],p.attacker[1]-p.player[1])-p.aim-p.offset;
    assert(Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))<1e-8,'invalid return path aim');
    if(p.distance>peak.distance)peak=p;
    if(i){
      playerTravel+=span(frames[i-1].player,p.player);
      attackerTravel+=span(frames[i-1].attacker,p.attacker);
    }
  }
  const first=frames[0],last=frames.at(-1);
  return {lostDistance:first.distance,peakDistance:peak.distance,peakMs:peak.ms,
    backDistance:last.distance,playerTravel,attackerTravel,
    maxAimError:Math.max(...frames.map(p=>Math.abs(p.offset))),
    clearSight:frames.every(p=>p.sight)};
}

// Only post-step observations describe the prompt before the controller reacts.
// Opening changes on the same tick may also include the effect of a press.
function counterReport(row){
  const {frameMs,openings,counterPath}=row;
  assert(Number.isSafeInteger(frameMs)&&frameMs>0&&openings[0]?.ms===0&&
    openings[0].active===false,'missing initial counter state');
  const windows=[];
  let active=null;
  for(const {ms,active:on} of openings){
    assert(ms%frameMs===0&&typeof on==='boolean','invalid opening state');
    if(on===!!active)continue;
    if(on){
      active={startMs:ms,endMs:null,steps:0,firstReadyMs:null,firstShownMs:null,
        firstBothMs:null,both:0,readyOnly:0,shownOnly:0,neither:0};
      windows.push(active);
    }else{
      active.endMs=ms;
      active=null;
    }
  }
  const steps=counterPath.filter(p=>{
    assert(['step','strike','due'].includes(p.phase),'unknown counter phase');
    return p.phase==='step';
  });
  let i=0;
  for(const w of windows){
    const stop=w.endMs??(row.end.ms+frameMs);
    assert(w.startMs<stop,'empty counter window');
    for(let ms=w.startMs;ms<stop;ms+=frameMs){
      const p=steps[i++];
      assert(p?.ms===ms&&Number.isFinite(p.window)&&p.window>0&&p.window<=1.6&&
        typeof p.ready==='boolean'&&typeof p.shown==='boolean'&&
        (!p.ready||p.aim==='target'),'missing or invalid counter step');
      w.steps++;
      if(p.ready)w.firstReadyMs??=ms;
      if(p.shown)w.firstShownMs??=ms;
      if(p.ready&&p.shown){
        w.firstBothMs??=ms;
        w.both++;
      }else if(p.ready)w.readyOnly++;
      else if(p.shown)w.shownOnly++;
      else w.neither++;
    }
  }
  assert(i===steps.length,'extra counter step');
  return windows;
}

function analyze(row){
  assert.equal(row.policy,'full');
  assert(['solo','room'].includes(row.fixture));
  const actors=row.fixture==='room'?['target','other']:['target'];
  const limit=row.end.ms;
  assert(Number.isSafeInteger(limit)&&limit>0);
  function ordered(events){
    assert(Array.isArray(events));
    let last=0;
    for(const event of events){
      assert(Number.isSafeInteger(event.ms)&&event.ms>=last&&event.ms<=limit,'invalid trace time');
      last=event.ms;
    }
  }
  ordered(row.combat);
  ordered(row.warnings);
  assert.equal(row.warnings[0]?.ms,0,'expected initial --warnings sample');
  // Polling twice at one simulation time cannot establish a visible interval.
  const samples=[];
  for(const w of row.warnings){
    assert(typeof w.text==='string'&&(w.source===null||w.source==='unknown'||actors.includes(w.source)));
    if(samples.at(-1)?.ms===w.ms)samples.pop();
    samples.push(w);
  }

  const swings=[],pending=new Map(),returns=[],clearFinishes=[];
  let resolved=0,uncertain=0;
  for(const event of row.combat){
    if(event.kind!=='wind'&&event.kind!=='resolved')continue;
    const {source,move,ms,result}=event;
    assert(actors.includes(source)&&['Sweep','Slam'].includes(move),'unexpected Chapel attack');
    if(event.kind==='wind'){
      assert(!pending.has(source),'overlapping windups from one attacker');
      pending.set(source,event);
      continue;
    }
    const start=pending.get(source);
    assert(start&&start.move===move&&start.ms<ms,'unmatched resolution');
    pending.delete(source);
    swings.push({source,move,wind:start.ms,contact:ms,result,attempts:0});
    resolved++;
    function damage(){
      const received=row.combat.filter(e=>e.kind==='incoming'&&e.ms===ms&&e.source===source);
      assert(received.length<=1&&received.every(e=>e.result===result&&
        Number.isFinite(e.taken)&&e.taken>=0),'inconsistent incoming event');
      if(['hit','parry','block'].includes(result))assert.equal(received.length,1,'missing incoming event');
      return received[0]?.taken??0;
    }
    // Trace entries are changes. Bearing alone does not restart the advice.
    if(move==='Slam'){
      let clear=null,dodge=null,serial;
      for(const w of samples){
        if(w.ms<start.ms)continue;
        if(w.ms>=ms)break;
        const advice=w.source===source&&w.text.match(/ · Slam · (Stay clear|Dodge)$/)?.[1];
        if(!advice||w.attackSerial!==serial)clear=dodge=null;
        serial=w.attackSerial;
        if(advice==='Stay clear'){
          if(clear===null||dodge!==null)clear=w.ms;
          dodge=null;
        }else if(advice==='Dodge'&&clear!==null&&dodge===null)dodge=w.ms;
      }
      if(clear!==null)clearFinishes.push({source,move,wind:start.ms,clear,dodge,
        dodgeMs:dodge===null?null:ms-dodge,contact:ms,result,damage:damage()});
    }
    let lastLabel=null,lost=null,ambiguous=false,textChanged=false;
    for(const w of samples){
      if(w.ms<start.ms)continue;
      if(w.ms>=ms)break;
      if(w.source==='unknown'){
        // Never connect two spans through an unattributed attack.
        lastLabel=null;
        textChanged=false;
        lost=null;
        ambiguous=true;
        continue;
      }
      if(w.source!==source||!w.text.split(' · ').includes(move)){
        if(lastLabel!==null){
          if(lost===null)lost=w.ms;
          if(w.text!==lastLabel)textChanged=true;
        }
        continue;
      }
      if(lost===null){
        lastLabel=w.text;
        continue;
      }
      returns.push({source,move,wind:start.ms,lost,back:w.ms,contact:ms,
        remainingMs:ms-w.ms,beforeText:lastLabel,backText:w.text,textChanged,result,damage:damage()});
      break; // Count the first confirmed return of each resolved windup.
    }
    if(ambiguous)uncertain++;
  }
  if(Object.hasOwn(row,'windPath')){
    ordered(row.windPath);
    for(const entry of returns){
      if(entry.source==='target')entry.movement=movement(row,entry);
    }
  }
  const report={resolved,pending:pending.size,uncertain,returns,clearFinishes};
  if(Object.hasOwn(row,'dodgeDecisions')){
    ordered(row.dodgeDecisions);
    for(const {source,move,ms} of pending.values())
      swings.push({source,move,wind:ms,contact:null,result:null,attempts:0});
    report.dodges=dodgeReport(row,swings);
  }
  if(Object.hasOwn(row,'counterPath')){
    ordered(row.openings);
    ordered(row.counterPath);
    report.counterWindows=counterReport(row);
  }
  return report;
}

module.exports={analyze};
if(require.main===module){
  const lines=require('node:readline').createInterface({input:process.stdin,crlfDelay:Infinity});
  lines.on('line',line=>{
    const row=JSON.parse(line);
    const {sha256,seed,fixture,input,reduced,frameMs,defenseMs,guardMs,slamDodgeOnly,clearStopMs,approachMs=280,outcome}=row;
    console.log(JSON.stringify({sha256,seed,fixture,input,reduced,frameMs,defenseMs,guardMs,slamDodgeOnly,clearStopMs,approachMs,
      outcome,...analyze(row)}));
  });
}
