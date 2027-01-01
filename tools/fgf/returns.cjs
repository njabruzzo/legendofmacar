// Read visible.cjs full --warnings JSONL on stdin. No controller or game access.
'use strict';
const assert=require('node:assert/strict');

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

  const pending=new Map(),returns=[],clearFinishes=[];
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
  return {resolved,pending:pending.size,uncertain,returns,clearFinishes};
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
