// Audit matched meter-only replays. All geometry and labels stay offline.
'use strict';
const assert=require('node:assert/strict');
const {summarize}=require('./alternation.cjs');

function trace(row){
  const {frameMs,combat,windPath,warnings}=row;
  const hits=[];
  let start=null,index=0,lastWarning=-1;
  for(const event of combat){
    if(event.source!=='target')continue;
    if(event.kind==='wind')start=event;
    if(event.kind!=='resolved')continue;
    const {ms,move,result}=event;
    assert(start&&start.move===move,'unpaired resolution');
    const incoming=combat.find(e=>e.ms===ms&&e.kind==='incoming'&&e.source==='target');
    const damaging=move==='Sweep'&&result==='hit'&&incoming?.taken>0;
    let last=null,blank=0,evadeMs=null;
    const frames={eligible:0,blank:0,markedPrimary:0,secondarySweep:0,unconfirmedSweep:0,other:0};
    for(let t=start.ms;t<ms;t+=frameMs){
      const p=windPath[index++];
      assert(p&&p.ms===t&&p.move===move,'missing wind sample');
      const i=p.warningIndex,w=warnings[i];
      // The post-step read precedes any input at t. A second read at t
      // can already reflect Dodge, so do not join by timestamp alone.
      assert(Number.isInteger(i)&&i>=lastWarning&&w&&w.ms<=t&&
        (!warnings[i+1]||warnings[i+1].ms>=t)&&warnings[i-1]?.ms!==t&&
        typeof p.primary==='string'&&p.primary===w.text&&typeof p.secondary==='string',
        'invalid HUD observation');
      lastWarning=i;
      assert([p.evade,p.shield,p.seconds,p.distance,p.offset].every(Number.isFinite)&&
        p.seconds>0&&p.shield>=0&&p.evade>=0&&p.distance>=0&&typeof p.sight==='boolean','invalid geometry or timers');
      if(!damaging)continue;
      const dx=p.player[0]-p.attacker[0],dy=p.player[1]-p.attacker[1];
      const delta=Math.atan2(dx,-dy)-p.aim;
      assert(Math.abs(p.distance-Math.hypot(dx,dy))<1e-8&&
        Math.abs(p.offset-Math.atan2(Math.sin(delta),Math.cos(delta)))<1e-8,'inconsistent geometry');
      const exposed=p.sight&&p.distance<2.72&&Math.abs(p.offset)<1.05;
      const rolling=p.evade-p.seconds>1e-9&&p.shield<=0;
      const press=combat.findLast(e=>e.kind==='evade'&&e.ms<t);
      assert(p.seconds*1000>ms-t-frameMs-1e-6&&p.seconds*1000<=ms-t+1e-6,
        'wind inconsistent with impact');
      const expected=press?Math.max(0,press.ms+270-t):0;
      assert(Math.abs(expected-p.evade*1000)<1e-5,
        'evade does not match accepted input');
      // Count only a continuous blank tail during this roll. Other actors
      // and ambiguous labels must not count as a blank display.
      if(exposed&&rolling){
        frames.eligible++;
        if(!p.primary&&!p.secondary)frames.blank++;
        else if(p.secondary.startsWith('Chapel · ')&&p.secondary.includes(' · Sweep · '))
          frames.secondarySweep++;
        else if(p.primary.includes(' · Sweep · ')){
          if(w.source==='target')frames.markedPrimary++;
          else frames.unconfirmedSweep++;
        }
        else frames.other++;
      }
      if(exposed&&rolling&&!p.primary&&!p.secondary){
        blank=evadeMs===press.ms?blank+1:1;
        evadeMs=press.ms;
      }else blank=0;
      last=p;
    }
    if(damaging){
      assert(last?.ms===ms-frameMs,'missing final pre-contact sample');
      hits.push({frames,windMs:start.ms,impactMs:ms,taken:incoming.taken,
        blankFrames:blank,firstBlankMs:blank?ms-blank*frameMs:null,
        evadeMs:blank?evadeMs:null,last});
    }
    start=null;
  }
  return hits;
}

function compare(base,observed){
  assert(['alternateDodge','alternateBlock'].includes(base.policy)&&
    [10,20,50].includes(base.frameMs)&&/^[0-9a-f]{64}$/.test(base.sha256));
  assert(base.sprint===true&&typeof base.followTarget?.cleared==='boolean'&&
    Array.isArray(base.rolls)&&['solo','room'].includes(base.fixture)&&
    ['keyboard','touch'].includes(base.input),'unexpected recording settings');
  assert(!Object.hasOwn(base,'warnings')&&!Object.hasOwn(base,'windPath'));
  const {warnings,hints,windPath,dodgeDecisions,...rest}=observed;
  assert([warnings,hints,windPath,dodgeDecisions].every(Array.isArray),'missing telemetry');
  // Includes the build, fixture, HUD onsets, control edges, contact
  // outcomes and terminal state, not just the win/loss result.
  assert.deepEqual(rest,base,'observation changed the recording');
  const {seed,fixture,input,policy,sha256,frameMs,outcome}=base;
  const {markedHits}=summarize(base);
  const hits=trace(observed);
  return {sha256,seed,fixture,input,policy,frameMs,outcome,markedHits,hits};
}

module.exports={trace,compare};
if(require.main===module){
  const lines=require('node:readline').createInterface({input:process.stdin,crlfDelay:Infinity});
  const pairs=new Map();
  lines.on('line',line=>{
    const row=JSON.parse(line);
    const key=[row.sha256,row.frameMs,row.policy,row.seed,row.fixture,row.input].join('/');
    if(!pairs.has(key))pairs.set(key,[]);
    const pair=pairs.get(key),i=Number(Object.hasOwn(row,'windPath'));
    assert(!pair[i],'duplicate '+key);
    pair[i]=row;
  });
  lines.on('close',()=>{
    assert(pairs.size,'no trials');
    for(const [key,pair] of pairs){
      assert(pair[0]&&pair[1],'incomplete pair '+key);
      console.log(JSON.stringify(compare(...pair)));
    }
  });
}
