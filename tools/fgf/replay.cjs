'use strict';
// From the repository root: node tools/fgf/replay.cjs > replays.json
// Record observations, never assert which policy should win.
const assert=require('node:assert/strict');
const load=require('node:module').createRequire(process.cwd()+'/package.json');
load('./src/first-person/Adventure.test'); // campaign globals, no test runner
const {Expedition,bearing}=load('./src/first-person/Underworld');
const book=load('./src/campaign/maps/campaign-levels.json');

const solo=process.argv.includes('--solo');
const policies=['held','timed'];
if(process.argv.includes('--opener'))policies.push('opener');
const poses={south:[0,1.8],east:[1.8,0],diagonal:[1.3,1.3]};
function setup(pose,random){
  const [type,value]=random.split(':');
  let seed=Number(value),draws=0;
  const g=new Expedition(book,null,()=>{
    draws++;
    if(type==='fixed')return Number(value);
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  });
  const foe=g.mobs.find(m=>m.key==='fangedSkeleton');
  g.s.ix=foe.ix;
  assert.equal(g.room.name,'Chapel of Teeth');
  // The original room has a second attacker. Remove only that actor for
  // the controlled duel after campaign initialization consumes its rolls.
  if(solo)g.mobs=g.mobs.filter(m=>m===foe||m.ix!==foe.ix);
  const [dx,dy]=poses[pose];
  Object.assign(g.p,{x:foe.x+dx,y:foe.y+dy});
  g.p.yaw=bearing(g.p,foe);
  assert(g.world.free(g.p.x,g.p.y)&&g.world.clear(g.p,foe,.29));
  return {g,foe,drawCount:()=>draws};
}

function duel(pose,stepMs,random,policy){
  const {g,foe,drawCount}=setup(pose,random);
  const actors=new Map(g.mobs.map((m,i)=>[m,i]));
  const inbound=[];
  const receive=g.receive;
  g.receive=function(m,...args){
    const before=this.s.party[0].hp;
    const result=receive.call(this,m,...args);
    inbound.push({actor:actors.get(m),target:m===foe,result,taken:before-this.s.party[0].hp});
    return result;
  };
  const player=g.s.party[0],startHp=player.hp,startFoe=foe.hp,startXp=g.s.xp,startKills=g.s.kills;
  const events=[];
  let ms=0,parried=false,minStamina=g.p.stamina;
  function state(){
    return {ms,hp:player.hp,foeHp:Math.max(0,foe.hp),stamina:g.p.stamina};
  }
  function record(kind,extra={}){
    events.push({...state(),kind,...extra});
  }
  record('start',{x:g.p.x,y:g.p.y,yaw:g.p.yaw,draws:drawCount()});
  while(ms<6000&&foe.hp>0&&!g.s.dead){
    // Give the skeleton a reason to guard, then wait for the same parry cue.
    const opening=policy==='opener'&&ms===0;
    const block=!opening&&policy!=='held'&&!parried&&foe.wind>0&&foe.wind<=.15+1e-9;
    const attack=opening||policy==='held'||parried;
    const guarded=foe.skeletonGuard===true;
    const before=state(),pending=g.pendingStrike,wind=foe.wind,recovery=foe.recovery;
    if(block&&!g.guarding)record('blockInput');
    g.tick(stepMs/1000,{block,attack});
    ms+=stepMs;
    minStamina=Math.min(minStamina,g.p.stamina);
    for(const hit of inbound)record('incoming',hit);
    inbound.length=0;
    if(!pending&&g.pendingStrike)record('swing',{onTarget:g.pendingStrike.target===foe});
    if(!wind&&foe.wind)record('windup',{duration:foe.duration});
    if(pending&&!g.pendingStrike)record('strikeEnd',{
      swingEffect:!!g.fx.swing,guardAtTickStart:guarded,feedback:g.message
    });
    if(guarded!==(foe.skeletonGuard===true))record(guarded?'guardDown':'guardUp');
    if(before.foeHp!==state().foeHp||before.hp!==player.hp)
      record('hpChange',{taken:before.hp-player.hp,dealt:before.foeHp-state().foeHp});
    if(wind&&!foe.wind){
      record('windEnd',{result:foe.outcome||'interrupted',recovery:foe.recovery,stagger:foe.stagger});
      if(foe.outcome==='parry')parried=true;
    }
    if(recovery&&!foe.recovery)record('recoveryEnd');
  }
  return {fixture:solo?'solo':'room',pose,stepMs,random,policy,...state(),minStamina,parried,draws:drawCount(),
    outcome:g.s.dead?'death':foe.hp<=0?'kill':'timeout',
    damageTaken:startHp-player.hp,damageDealt:startFoe-state().foeHp,
    kills:g.s.kills-startKills,xp:g.s.xp-startXp,events};
}

// Measure one warning and stop at its resolution. Never use time remaining
// to schedule the press. The first HUD threat can be the other skeleton.
function response(pose,stepMs,random,delayMs){
  const {g,foe}=setup(pose,random);
  const player=g.s.party[0],hp=player.hp;
  let cue=null,ms=0,pressedMs=null,guardSeenMs=null;
  while(ms<6000&&!g.s.dead&&foe.hp>0){
    const warning=g.incoming();
    if(!cue&&warning){
      assert(!warning.spell,'Expected a Chapel melee warning');
      cue={source:warning.source,ms,sector:warning.sector,attack:warning.attack};
    }
    const block=cue!==null&&ms-cue.ms>=delayMs;
    if(block&&pressedMs===null)pressedMs=ms;
    g.tick(stepMs/1000,{attack:ms===0,block});
    ms+=stepMs;
    if(g.guarding&&guardSeenMs===null)guardSeenMs=ms;
    if(cue&&!cue.source.wind)break;
  }
  const resolved=cue!==null&&!cue.source.wind;
  return {fixture:solo?'solo':'room',pose,stepMs,random,delayMs,
    cueMs:cue?.ms??null,source:cue?(cue.source===foe?'target':'other'):null,
    sector:cue?.sector??null,attack:cue?.attack??null,pressedMs,guardSeenMs,
    resolvedMs:resolved?ms:null,result:resolved?(cue.source.outcome||'interrupted'):'unresolved',
    damageTaken:hp-player.hp,stamina:g.p.stamina};
}

function responseMatrix(){
  const rows=[];
  for(const pose of Object.keys(poses))for(const step of [10,20,50])
    for(const random of ['fixed:0.6','fixed:0.8','seed:22','seed:482']){
      const delays=[0,150,300,310,320,450,550,570,580,650];
      const group=delays.map(delay=>response(pose,step,random,delay));
      for(const row of group){
        assert.deepEqual(row,response(pose,step,random,row.delayMs),'Response diverged');
        assert.deepEqual([row.cueMs,row.source,row.sector,row.attack],
          [group[0].cueMs,group[0].source,group[0].sector,group[0].attack],'Unequal warnings');
        if(row.pressedMs!==null){
          assert.equal(row.pressedMs-row.cueMs,Math.ceil(row.delayMs/step)*step);
        }
      }
      rows.push(...group);
    }
  return rows;
}

function duels(){
  const rows=[];
  for(const pose of Object.keys(poses))for(const step of [10,20,50])
    for(const random of ['fixed:0.25','fixed:0.3','fixed:0.6','fixed:0.875','fixed:0.95','seed:22','seed:482','seed:2026']){
      const group=policies.map(policy=>{
        const row=duel(pose,step,random,policy);
        assert.deepEqual(row,duel(pose,step,random,policy),'Replay diverged');
        return row;
      });
      for(const row of group.slice(1))assert.deepEqual(group[0].events[0],row.events[0],'Unequal opening');
      rows.push(...group);
    }
  return rows;
}

// Release both buttons after parrying. Sample input boundaries until the
// original stagger expires. The warning has HUD priority over the opening.
function observeWindow(g,foe,stepMs){
  const hp=g.s.party[0].hp,intervals=[];
  let elapsed=0,eligibleMs=0,unopposedMs=0;
  while(foe.stagger>0&&foe.hp>0&&!g.s.dead&&elapsed<6000){
    const warning=g.incoming(),eligible=g.canRiposte(foe);
    const source=warning?(warning.source===foe?'target':'other'):null;
    const sector=warning?.sector??null,attack=warning?.attack??null;
    const last=intervals.at(-1);
    if(!last||last.eligible!==eligible||last.source!==source||
        last.sector!==sector||last.attack!==attack){
      intervals.push({fromMs:elapsed,eligible,source,sector,attack});
    }
    if(eligible){
      eligibleMs+=stepMs;
      if(!warning)unopposedMs+=stepMs;
    }
    g.tick(stepMs/1000,{});
    elapsed+=stepMs;
    intervals.at(-1).toMs=elapsed;
  }
  return {intervals,eligibleMs,unopposedMs,damageAfterParry:hp-g.s.party[0].hp,
    expired:foe.stagger<=0};
}

// The second skeleton can land a hit after the target dies. Keep the same
// observation horizon for every decision, even after a lethal riposte.
function followThrough(g,foe,stepMs,policy){
  const player=g.s.party[0],hp=player.hp,xp=g.s.xp,kills=g.s.kills;
  const start={hp,foeHp:foe.hp,stamina:g.p.stamina,eligible:g.canRiposte(foe)};
  const incoming=[],receive=g.receive;
  let elapsed=0,minStamina=start.stamina,impactMs=null,guardMs=null;
  g.receive=function(m,...args){
    const before=player.hp;
    const result=receive.call(this,m,...args);
    incoming.push({ms:elapsed+stepMs,source:m===foe?'target':'other',result,taken:before-player.hp});
    return result;
  };
  if(policy!=='hold')g.command('attack');
  while(elapsed<1500&&!g.s.dead&&!g.s.won){
    const block=policy==='hold'||(policy==='reblock'&&elapsed>0);
    const pending=g.pendingStrike;
    g.tick(stepMs/1000,{block});
    elapsed+=stepMs;
    if(pending&&!g.pendingStrike)impactMs=elapsed;
    if(guardMs===null&&g.guarding)guardMs=elapsed;
    minStamina=Math.min(minStamina,g.p.stamina);
  }
  return {start,elapsed,impactMs,guardMs,incoming,hp:player.hp,damageTaken:hp-player.hp,
    foeHp:Math.max(0,foe.hp),stamina:g.p.stamina,minStamina,kills:g.s.kills-kills,xp:g.s.xp-xp};
}

// Start with the same one-tick opener as --response. Vary only the
// post-parry input. Sample eligibility before dispatch, not after contact.
function counter(pose,stepMs,random,delayMs,input,policy){
  const {g,foe}=setup(pose,random);
  const player=g.s.party[0],hp=player.hp,xp=g.s.xp;
  let ms=0,cue=null,blockMs=null,parryMs=null,pressMs=null,eligible=null;
  let impactMs=null,base=null,raw=null,applied=null,surprise=false;
  const blow=g.blow;
  g.blow=function(i,target,...rest){
    const before=target.hp;
    const amount=blow.call(this,i,target,...rest);
    if(pressMs!==null&&i===0&&target===foe){
      base=amount;
      impactMs=ms+stepMs;
      raw=before;
    }
    return amount;
  };
  while(ms<6000&&!g.s.dead&&foe.hp>0){
    const warning=g.incoming();
    if(!cue&&warning)cue={source:warning.source,ms};
    const block=cue!==null&&ms-cue.ms>=450&&parryMs===null;
    if(block&&blockMs===null)blockMs=ms;
    const press=parryMs!==null&&pressMs===null&&ms-parryMs>=delayMs;
    if(press){
      pressMs=ms;
      eligible=g.canRiposte(foe);
      if(input==='command')g.command('attack');
    }
    if(pressMs!==null&&g.pendingStrike)surprise=!!g.pendingStrike.surprise;
    g.tick(stepMs/1000,{attack:ms===0||(press&&input==='tick'),block});
    ms+=stepMs;
    if(cue&&parryMs===null&&!cue.source.wind){
      if(cue.source!==foe||cue.source.outcome!=='parry')break;
      parryMs=ms;
      if(input==='observe'||input==='follow')break;
    }
    if(pressMs!==null&&!g.pendingStrike)break;
  }
  if(input==='follow'){
    return {fixture:solo?'solo':'room',pose,stepMs,random,policy,cueMs:cue?.ms??null,blockMs,parryMs,
      follow:parryMs===null?null:followThrough(g,foe,stepMs,policy)};
  }
  if(input==='observe'){
    return {fixture:solo?'solo':'room',pose,stepMs,random,cueMs:cue?.ms??null,blockMs,parryMs,
      window:parryMs===null?null:observeWindow(g,foe,stepMs)};
  }
  let result='noRoll';
  if(base!==null){
    applied=raw-Math.max(0,foe.hp);
    raw-=foe.hp;
    result=!base?'miss':surprise?'surprise':raw===base*2?'double':raw===base?'single':'other';
  }
  return {fixture:solo?'solo':'room',pose,stepMs,random,input,delayMs,
    cueMs:cue?.ms??null,blockMs,parryMs,pressMs,eligible,impactMs,base,raw,applied,
    result,foeHp:Math.max(0,foe.hp),damageTaken:hp-player.hp,xp:g.s.xp-xp,stamina:g.p.stamina};
}

function counterMatrix(mode){
  const rows=[];
  for(const pose of Object.keys(poses))for(const step of [10,20,50])
    for(const random of ['fixed:0.6','fixed:0.8','seed:22','seed:482']){
      if(mode==='--follow-through'){
        const group=['hold','strike','reblock'].map(policy=>{
          const run=()=>counter(pose,step,random,null,'follow',policy);
          const row=run();
          assert.deepEqual(row,run(),'Follow-through diverged');
          return row;
        });
        const opening=r=>[r.cueMs,r.blockMs,r.parryMs,r.follow?.start];
        for(const row of group.slice(1))assert.deepEqual(opening(row),opening(group[0]),'Unequal parry');
        rows.push(...group);
        continue;
      }
      if(mode==='--window'){
        const row=counter(pose,step,random,null,'observe');
        assert.deepEqual(row,counter(pose,step,random,null,'observe'),'Window diverged');
        rows.push(row);
        continue;
      }
      let opening;
      for(const delay of [0,750,800,820,830,840,860,1050])for(const input of ['command','tick']){
        const row=counter(pose,step,random,delay,input);
        assert.deepEqual(row,counter(pose,step,random,delay,input),'Counter diverged');
        const times=[row.cueMs,row.blockMs,row.parryMs];
        opening??=times;
        assert.deepEqual(times,opening,'Unequal parry timing');
        if(row.pressMs!==null)assert.equal(row.pressMs-row.parryMs,Math.ceil(delay/step)*step);
        rows.push(row);
      }
    }
  return rows;
}

const modes=['--follow-through','--counter','--window','--response','--opener'].filter(m=>process.argv.includes(m));
assert(modes.length<=1,'Choose one replay mode');
if(['--follow-through','--window','--counter'].includes(modes[0])){
  console.log(JSON.stringify(counterMatrix(modes[0])));
}else if(modes[0]==='--response'){
  console.log(JSON.stringify(responseMatrix()));
}else console.log(JSON.stringify(duels()));
