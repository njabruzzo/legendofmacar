// Validate a complete visible.cjs trial matrix from JSONL without loading the game.
'use strict';
const assert=require('node:assert/strict');
const {isDeepStrictEqual}=require('node:util');
const policies=['full','held','tap','noBlock','noDodge','noCounter','skipBlock','skipDodge'];
const fixtures=['solo','room'], inputs=['keyboard','touch'];

function checkControls(row){
  const {policy,controls,frameMs,end}=row;
  const presses={attack:0,guard:0,dodge:0,forward:0};
  let held=null,last=0;
  for(const {cmd,on,ms} of controls){
    assert(Object.hasOwn(presses,cmd)&&typeof on==='boolean','invalid control');
    assert(Number.isInteger(ms)&&ms>=last&&ms<=end.ms&&ms%frameMs===0,'invalid edge time');
    if(on)assert(ms<end.ms,'press at or after trial end');
    last=ms;
    assert.equal(held,on?null:cmd,'overlapping or unmatched inputs');
    if(on)presses[cmd]++;
    held=on?cmd:null;
  }
  assert.equal(held,null,'unreleased control');
  if(policy==='held'||policy==='tap'){
    const expected=[];
    if(policy==='held')expected.push([0,'attack',true],[end.ms,'attack',false]);
    else for(let ms=0;ms<end.ms;ms+=200)expected.push([ms,'attack',true],[ms,'attack',false]);
    assert.deepEqual(controls.map(({ms,cmd,on})=>[ms,cmd,on]),expected,'wrong attack cadence');
  }
  if(['noBlock','skipBlock'].includes(policy))assert.equal(presses.guard,0,'unexpected guard');
  if(['noDodge','skipDodge'].includes(policy))assert.equal(presses.dodge+presses.forward,0,'unexpected dodge or approach');
  if(policy==='noCounter')assert.equal(presses.attack,0,'unexpected attack');
  return presses;
}

// Use the resolution, since clearing a pending strike can also mean cancellation.
// Grip-center pixels are sampled independently of the weapon head and HUD.
function gripReport(row,defense){
  if(!Object.hasOwn(row,'grips'))return null;
  assert(Array.isArray(row.grips)&&row.grips.length&&Array.isArray(row.resolutions)&&
    typeof row.reduced==='boolean','incomplete grip trace');
  const frames=new Map();
  let raised=0,both=0,missingPositions=0,last=-1;
  for(const {ms,drop,opacity,points} of row.grips){
    assert(Number.isInteger(ms)&&ms>last&&ms<=row.end.ms&&ms%row.frameMs===0,
      'invalid grip sample time');
    last=ms;
    assert(Number.isFinite(drop)&&Number.isFinite(opacity)&&opacity>=0&&opacity<=1&&
      Array.isArray(points)&&points.length===2,'invalid grip sample');
    for(const p of points)assert(typeof p.inView==='boolean'&&
      (p.alpha===null||(Number.isInteger(p.alpha)&&p.alpha>=0&&p.alpha<=255)),'invalid grip point');
    let status='loweredOrFaded';
    if(drop===0&&opacity===1){
      raised++;
      status=points.every(p=>p.inView&&p.alpha===255)?'both':'offscreenOrNotOpaque';
      if(status==='both'){
        const [a,b]=points;
        if(points.every(p=>!Object.hasOwn(p,'screenX')&&!Object.hasOwn(p,'screenY'))){
          status='missingPositions';
          missingPositions++;
        }else{
          assert(points.every(p=>Number.isFinite(p.screenX)&&p.screenX>=0&&
            Number.isFinite(p.screenY)&&p.screenY>=0),'invalid visible grip coordinates');
          assert(Math.hypot(a.screenX-b.screenX,a.screenY-b.screenY)>=1,'overlapping grip centers');
          both++;
        }
      }
    }
    frames.set(ms,status);
  }
  const counts=()=>({both:0,missingPositions:0,offscreenOrNotOpaque:0,loweredOrFaded:0,missing:0});
  const report={raised,both,missingPositions,hit:counts(),guard:counts(),miss:counts(),cancel:0,pending:0};
  const swings=row.combat.filter(e=>e.kind==='swing');
  assert.equal(row.resolutions.length,swings.length,'unpaired swing');
  let previous=-1;
  for(const [i,{startMs,ms,aim,result}] of row.resolutions.entries()){
    assert(swings[i].ms===startMs&&swings[i].aim===aim&&
      Number.isInteger(ms)&&ms>=startMs&&ms<=row.end.ms&&ms%row.frameMs===0,
      'invalid swing resolution');
    if(result==='cancel'||result==='pending'){
      report[result]++;
      continue;
    }
    assert(['hit','guard','miss'].includes(result)&&ms>previous,'invalid impact');
    previous=ms;
    report[result][frames.get(ms)??'missing']++;
  }
  // A painted flanker hit or adjacent frame cannot establish grip visibility
  // when the marked opponent falls. Only use a verified lethal counter.
  if(defense===undefined)defense=defenseReport(row);
  const ms=defense?.openings.find(o=>o.hitMs!==null)?.hitMs;
  report.markedCounter=ms===undefined?null:{ms,status:frames.get(ms)??'missing'};
  return report;
}

// Reconstruct marked defense credit from outcomes, independently of the flags.
// A blocked Sweep can cost HP. A missed Slam is not a successful dodge.
function defenseReport(row){
  if(!row.stamina||!row.resolutions)return null;
  const {contacts}=row.stamina;
  const marked=row.combat.filter(e=>e.kind==='resolved'&&e.source==='target');
  assert(Array.isArray(contacts)&&contacts.length===marked.length,'missing marked contacts');
  const openings=[];
  const received=row.combat.filter(e=>e.kind==='incoming'&&e.source==='target');
  const setbacks=[];
  let first=null;
  for(const [i,c] of contacts.entries()){
    const {ms,move,result}=marked[i];
    assert(c.ms===ms&&c.move===move&&c.result===result&&['Sweep','Slam'].includes(move),
      'marked contact mismatch');
    assert(!i||ms>marked[i-1].ms,'simultaneous marked contacts');
    const incoming=received.filter(e=>e.ms===ms);
    assert(incoming.length<=1&&incoming.every(e=>e.result===result&&
      Number.isFinite(e.taken)&&e.taken>=0),'inconsistent incoming result');
    if(['hit','block','parry'].includes(result))assert.equal(incoming.length,1,'missing incoming result');
    if(result==='hit'){
      assert(incoming[0].taken>0,'missing hit damage');
      setbacks.push({ms,move,taken:incoming[0].taken,lostCredit:first});
    }
    const defended=move==='Sweep'?['parry','block'].includes(result):result==='dodge';
    if(!defended)first=null;
    else if(!first)first=move;
    const open=first!==null&&first!==move;
    if(open){
      assert(Number.isFinite(c.window)&&c.window<=1.6&&c.window>=1.6-row.frameMs/1000-1e-9,'missing earned window');
      openings.push({first,ms,windowMs:c.window*1000,attempts:0,hitMs:null});
      first=null;
    }else assert.equal(c.window,0,'unearned window');
    assert(c.guard===!open&&c.sweep===(first==='Sweep')&&c.slam===(first==='Slam'),
      'unexpected guard or defense credit');
  }
  for(const hit of received)assert(marked.some(e=>e.ms===hit.ms),'unpaired marked impact');
  const swings=row.combat.filter(e=>e.kind==='swing');
  const damage=row.combat.filter(e=>e.kind==='damage'&&e.source==='target');
  assert.equal(row.resolutions.length,swings.length,'unpaired swing');
  let hits=0;
  for(const [i,r] of row.resolutions.entries()){
    const swing=swings[i];
    assert(r.startMs===swing.ms&&r.aim===swing.aim&&Number.isInteger(r.ms)&&
      r.ms>=r.startMs&&r.ms<=row.end.ms&&r.ms%row.frameMs===0,'swing mismatch');
    if(r.aim!=='target')continue;
    const hit=r.result==='hit';
    assert.equal(typeof swing.counter,'boolean','invalid counter flag');
    if(!swing.counter){
      assert(!hit,'marked hit without counter');
      continue;
    }
    const opening=openings.findLast(o=>o.ms<=r.startMs);
    assert(opening&&r.startMs-opening.ms<opening.windowMs-1e-6,'counter outside opening');
    if(r.startMs===opening.ms){
      const resolved=marked.find(e=>e.ms===opening.ms);
      assert(row.combat.indexOf(resolved)<row.combat.indexOf(swing),'counter before opening');
    }
    assert(row.controls.some(e=>e.ms===r.startMs&&e.cmd==='attack'&&e.on===true),
      'counter without fresh press');
    opening.attempts++;
    if(hit){
      assert.equal(r.ms-r.startMs,200,'unexpected maul impact time');
      assert(r.ms-opening.ms<opening.windowMs-1e-6,'late counter hit');
      assert(r.damage===12&&damage[hits]?.ms===r.ms&&damage[hits].hp===0,'unmatched counter damage');
      opening.hitMs=r.ms;
      hits++;
    }
  }
  assert(hits===damage.length&&hits===Number(row.end.foeHp===0),'unearned marked damage');
  // A new marked hit ends the previous attempt. An unused opening
  // still proves the player rebuilt both defenses during that interval.
  const afterHits=setbacks.map((hit,i)=>{
    const nextHitMs=setbacks[i+1]?.ms??null;
    const earned=openings.filter(o=>o.ms>hit.ms&&(nextHitMs===null||o.ms<nextHitMs));
    const counter=earned.find(o=>o.hitMs!==null&&(nextHitMs===null||o.hitMs<nextHitMs));
    return {...hit,nextHitMs,firstOpenDelayMs:earned.length?earned[0].ms-hit.ms:null,
      openings:earned.length,counterHitMs:counter?.hitMs??null};
  });
  return {contacts:contacts.length,openings,afterHits};
}

// Count committed moves, not HUD changes. A second attacker can mask a windup.
// Spacing includes repositioning and recovery, not just the chosen cooldown.
function commitmentReport(combat){
  const moves=[],windMs=[],gapsMs=[];
  let firstWindMs=null,resolved=null,start=null,repeats=0;
  for(const {kind,source,move,ms,result} of combat){
    if(kind!=='wind'&&kind!=='resolved')continue;
    if(source==='other')continue;
    assert.equal(source,'target','invalid attacker');
    assert(move==='Sweep'||move==='Slam','invalid marked move');
    if(kind==='wind'){
      assert(start===null,'overlapping marked windups');
      if(resolved!==null){
        assert(ms>resolved,'invalid marked spacing');
        gapsMs.push(ms-resolved);
      }
      firstWindMs??=ms;
      if(moves.at(-1)===move)repeats++;
      moves.push(move);
      start=ms;
    }else{
      assert(start!==null&&ms>start&&moves.at(-1)===move,'unmatched marked resolution');
      assert(typeof result==='string'&&result.length,'missing marked outcome');
      windMs.push(ms-start);
      resolved=ms;
      start=null;
    }
  }
  return {firstWindMs,moves,windMs,gapsMs,repeats,pending:start!==null};
}

// Compare logical inputs independently of DOM event types, serials and layout.
// A matching result does not imply that the intervening actions matched.
function firstDifference(keyboard,touch){
  for(let i=0;i<Math.max(keyboard.length,touch.length);i++){
    if(!isDeepStrictEqual(keyboard[i],touch[i]))
      return {index:i,keyboard:keyboard[i]??null,touch:touch[i]??null};
  }
  return null;
}

function matrix(seeds){
  assert(seeds.length&&seeds.every(n=>Number.isInteger(n)&&n>=0&&n<=0xffffffff)&&
    new Set(seeds).size===seeds.length,'supply distinct unsigned seeds');
  const missing=new Set(),summary=[],pairs=new Map();
  for(const seed of seeds)for(const fixture of fixtures)for(const input of inputs)
    for(const policy of policies)missing.add([seed,fixture,input,policy].join('/'));
  let settings;
  function add(row){
    const {sha256,seed,fixture,input,policy,frameMs,end,outcome,combat}=row;
    const key=[seed,fixture,input,policy].join('/');
    assert(seeds.includes(seed)&&fixtures.includes(fixture)&&inputs.includes(input)&&
      policies.includes(policy)&&missing.has(key),'duplicate or unexpected trial '+key);
    assert(typeof sha256==='string'&&/^[a-f0-9]{64}$/.test(sha256)&&[10,20,50].includes(frameMs),'invalid build or step');
    for(const option of ['setup','guardMs','defenseMs','approachMs','clearStopMs','retryCounter',
      'dodgeHint','slamHandoff','secondaryTrace','warnings','extra','viewport','followTarget'])
      assert(!Object.hasOwn(row,option),'expected standard controls and viewport, found '+option);
    const {sprint=false,reduced=false}=row;
    assert.equal(typeof sprint,'boolean','invalid sprint flag');
    const config={sha256,frameMs,sprint,reduced,defenseTrace:!!(row.stamina&&row.resolutions),
      grips:Object.hasOwn(row,'grips')};
    assert.equal(typeof config.reduced,'boolean');
    if(settings)assert.deepEqual(config,settings,'mixed build, step, movement, motion or telemetry');
    const {ms,hp,foeHp,kills}=end;
    assert(Number.isInteger(ms)&&ms>0&&ms<=30000&&ms%frameMs===0&&
      Number.isFinite(hp)&&Number.isFinite(foeHp)&&Number.isInteger(kills)&&kills>=0,'invalid end state');
    const otherKills=kills-Number(foeHp===0);
    assert(foeHp>=0&&(otherKills===0||(fixture==='room'&&otherKills===1)),
      'kill count inconsistent with fixture');
    const expected=hp<=0?'death':foeHp<=0?'kill':kills>0?'other-kill':'timeout';
    assert.equal(outcome,expected,'outcome mismatch '+key);
    if(outcome==='timeout')assert.equal(ms,30000,'early timeout');
    assert(Array.isArray(row.controls)&&Array.isArray(combat),'missing trace');
    const presses=checkControls(row);
    const dodges=row.controls.filter(c=>c.on&&c.cmd==='dodge');
    const attack=row.controls.find(c=>c.on&&c.cmd==='attack');
    let last=0,swings=0,evades=0,counterSwings=0;
    for(const event of combat){
      assert(Number.isInteger(event.ms)&&event.ms>=last&&event.ms<=ms&&event.ms%frameMs===0,
        'invalid combat time');
      last=event.ms;
      if(event.kind==='swing'){
        assert(attack&&attack.ms<=last,'swing without attack');
        assert.equal(typeof event.counter,'boolean','invalid counter flag');
        swings++;
        if(event.counter&&event.aim==='target')counterSwings++;
      }
      if(event.kind==='evade'){
        assert(dodges[evades]?.ms<=last,'evade without dodge');
        evades++;
      }
    }
    const commitments=commitmentReport(combat);
    const defense=defenseReport(row);
    const grip=gripReport(row,defense);
    settings??=config;
    missing.delete(key);
    const pairKey=[seed,fixture,policy].join('/');
    if(!pairs.has(pairKey))pairs.set(pairKey,{});
    pairs.get(pairKey)[input]={controls:row.controls.map(({ms,cmd,on})=>({ms,cmd,on})),
      forward:presses.forward>0,combat,end,outcome};
    summary.push({seed,fixture,input,policy,outcome,ms,hp,presses,swings,evades,counterSwings,grip,defense,commitments});
  }
  function finish(){
    assert(!missing.size,'missing trial '+missing.values().next().value);
    const totals={};
    for(const policy of policies)totals[policy]={kill:0,death:0,timeout:0,'other-kill':0};
    for(const row of summary)totals[row.policy][row.outcome]++;
    // One comparison per seed and fixture. Never pool solo and room starts.
    const openers=[];
    for(const seed of seeds)for(const fixture of fixtures){
      const group=summary.filter(r=>r.seed===seed&&r.fixture===fixture);
      const moves=new Set(),times=new Set();
      let absent=0;
      for(const {commitments:c} of group){
        if(c.firstWindMs===null){absent++;continue;}
        moves.add(c.moves[0]);
        times.add(c.firstWindMs);
      }
      openers.push({seed,fixture,absent,moves:[...moves].sort(),timesMs:[...times].sort((a,b)=>a-b)});
    }
    const comparisons=[];
    for(const seed of seeds)for(const fixture of fixtures)for(const policy of policies){
      const {keyboard,touch}=pairs.get([seed,fixture,policy].join('/'));
      comparisons.push({seed,fixture,policy,
        forward:{keyboard:keyboard.forward,touch:touch.forward},
        firstControl:firstDifference(keyboard.controls,touch.controls),
        firstCombat:firstDifference(keyboard.combat,touch.combat),
        sameOutcome:keyboard.outcome===touch.outcome,
        sameEnd:isDeepStrictEqual(keyboard.end,touch.end)});
    }
    return {...settings,seeds,totals,openers,comparisons,trials:summary};
  }
  return {add,finish};
}

module.exports={matrix,checkControls,gripReport,defenseReport,commitmentReport};
if(require.main===module){
  const report=matrix(process.argv.slice(2).map(s=>{
    assert(/^(0|[1-9]\d*)$/.test(s),'expected decimal seeds');
    return Number(s);
  }));
  const lines=require('node:readline').createInterface({input:process.stdin,crlfDelay:Infinity});
  lines.on('line',line=>report.add(JSON.parse(line)));
  lines.on('close',()=>console.log(JSON.stringify(report.finish())));
}
