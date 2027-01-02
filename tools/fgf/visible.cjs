// Offline Chromium probe for a standalone built from the opt-in Chapel duel branch.
// See README.md for the synthetic two-actor fixture and simulated timing.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const crypto=require('node:crypto');
const puppeteer=require('puppeteer-core');
const {positionals,values,tokens}=require('node:util').parseArgs({
  options:{'slam-dodge-only':{type:'boolean'},'slam-handoff':{type:'boolean'},'guard-ms':{type:'string'},'retry-counter':{type:'boolean'},'dodge-hint':{type:'boolean'},
    'approach-ms':{type:'string'},'clear-stop-ms':{type:'string'},
    'wind-path':{type:'boolean'},'warning-angles':{type:'boolean'},'pending-counter':{type:'boolean'},tape:{type:'string'},meter:{type:'boolean'},sprint:{type:'boolean'},gauntlets:{type:'boolean'},secondary:{type:'boolean'},'reload-credit':{type:'boolean'},progress:{type:'boolean'},company:{type:'boolean'},stamina:{type:'boolean'},rolls:{type:'boolean'},'meter-handoff':{type:'boolean'},sources:{type:'boolean'},warnings:{type:'boolean'},'defense-ms':{type:'string'},'follow-target':{type:'boolean'},comparison:{type:'boolean'},compact:{type:'boolean'},openings:{type:'boolean'},reduced:{type:'boolean'},grips:{type:'boolean'},contacts:{type:'boolean'},seed:{type:'string'},depleted:{type:'boolean'}},allowPositionals:true,tokens:true
});
for(const name of Object.keys(values))
  assert(tokens.filter(t=>t.kind==='option'&&t.name===name).length===1,'Repeated option --'+name);
const [file,filter='all',frame='20']=positionals;
assert(file&&positionals.length<=3,'Expected standalone, optional policy and frame step');
const depleted=!!values.depleted;
if(values.seed!==undefined)
  assert(/^(0|[1-9]\d{0,9})$/.test(values.seed)&&Number(values.seed)<=0xffffffff,'Expected an unsigned 32-bit seed');
assert(!values.comparison||(filter==='all'&&values.seed===undefined),
  'Comparison uses a fixed policy set and seeds');
const seeds=values.comparison?[101,202,303,404]:
  values.seed===undefined?[22,44]:[Number(values.seed)];
const frameMs=Number(frame);
const reloadCredit=!!values['reload-credit'];
assert(!reloadCredit||values.progress,'--reload-credit requires --progress');
const maskedProgress=['alternateBlock','alternateDodge'].includes(filter);
if(values.sources){
  const required=['sources','seed','sprint','meter','follow-target','contacts','rolls','stamina'];
  assert((filter==='aligned'||maskedProgress)&&frameMs===20&&
    required.every(k=>Object.hasOwn(values,k))&&Object.keys(values).every(k=>required.includes(k)||k==='grips'),
    'Sources requires aligned or meter alternation at 20 ms with '+required.map(k=>'--'+k).join(' '));
}
if(values.progress)assert((filter==='full'||(maskedProgress&&values.meter&&!reloadCredit))&&
  frameMs===20&&values.seed!==undefined&&values.stamina&&
  Object.keys(values).every(k=>['progress','reload-credit','meter','seed','sprint','stamina','contacts','rolls','compact','follow-target'].includes(k)),
  'Progress requires full or meter alternation at 20 ms with --seed and --stamina. Reload requires full');
if(values.company)assert(filter==='held'&&frameMs===20&&values.seed!==undefined&&
  Object.keys(values).every(k=>['company','seed','sprint'].includes(k)),
  'Company requires held 20 --seed N with optional --sprint');
const deadline=filter==='deadline',disengage=['disengage','disengageDodge'].includes(filter);
if(deadline||disengage)assert(frameMs===20&&values.seed!==undefined&&Object.keys(values).length===1,
  'Deadline or disengage requires 20 ms and only --seed N');
const priority=filter==='priority',cutoff=filter==='cutoff',directions=filter==='directions',escape=directions||filter==='escape',sidestep=escape||cutoff||filter==='sidestep';
if(sidestep)assert(frameMs===20&&values.seed==='270'&&values.compact&&
  Object.keys(values).every(k=>['seed','compact','reduced'].includes(k)),
  'Sidestep, cutoff, escape and directions require 20 ms, --seed 270 and --compact, with optional --reduced');
if(priority)assert(frameMs===20&&values.seed!==undefined&&
  Object.keys(values).every(k=>['seed','compact','reduced'].includes(k)),
  'Priority requires 20 ms and --seed, with optional --compact and --reduced');
const policies=['full','held','tap','noBlock','noDodge','noCounter'];
const alternates=['alternateBlock','alternateDodge'];
const committed=['committedBlock','committedDodge'];
const retry=filter==='retry',again=filter==='again';
assert(!values.meter||(!again&&!retry),'Meter reports require a single fight');
assert(!values.sprint||(!again&&!retry),'Sprint matching requires a single fight');
const playback=filter==='frozen';
assert(playback===(values.tape!==undefined),'Only frozen playback takes --tape and it requires a source file');
assert(!playback||(values.seed!==undefined&&values['follow-target']&&!depleted&&!values.compact),
  'Frozen playback needs --seed, --follow-target and the default fixture and stamina');
const followTarget=!!values['follow-target'];
assert(!followTarget||(!again&&!retry),'Following the target requires a single fight');
const openings=!!(values.openings||values.compact);
assert(!openings||(!again&&!retry),'Opening reports require a single fight');
assert(!values.gauntlets||values.grips,'Gauntlet samples require --grips');
assert(!values.reduced||priority||sidestep||values.grips,'Reduced motion requires --grips');
assert(!(values.contacts||values.grips)||(!again&&!retry),'Contact reporting requires a single fight');
assert(!again||!depleted,'Fight again requires normal stamina');
assert(!retry||!depleted,'Retry requires normal stamina');
const pendingCounter=!!values['pending-counter'];
assert(!pendingCounter||(values.contacts&&values.rolls&&followTarget&&!playback&&!again&&!retry),
  'Pending counter requires --contacts --rolls --follow-target and a single live fight');
const omissions=['skipBlock','skipDodge'];
const timing=['counterExit','lateCounter'];
assert(deadline||disengage||priority||sidestep||playback||again||retry||filter==='all'||policies.includes(filter)||alternates.includes(filter)||
  committed.includes(filter)||omissions.includes(filter)||filter==='aligned'||timing.includes(filter),'Unknown policy');
assert([10,20,50].includes(frameMs),'Expected 10, 20 or 50 ms');
assert(!values.stamina||(!again&&!retry),'Stamina reports require a single fight');
assert(!values.rolls||values.contacts||values.grips,'Roll reports require --contacts or --grips');
const meterHandoff=!!values['meter-handoff'];
if(meterHandoff){
  const required=['meter-handoff','warnings','seed','sprint','meter','follow-target','contacts','rolls','stamina'];
  assert((filter==='aligned'||maskedProgress)&&frameMs===20&&required.every(k=>Object.hasOwn(values,k))&&
    Object.keys(values).every(k=>required.includes(k)||k==='secondary'),
    'Meter handoff requires aligned or meter alternation at 20 ms with '+required.map(k=>'--'+k).join(' '));
}
const traceAlternate=alternates.includes(filter)&&!!values.warnings;
const alignedWarnings=filter==='aligned'&&!!values.warnings;
assert(!values.warnings||meterHandoff||filter==='full'||(alignedWarnings&&values.meter&&
  !values['slam-handoff']&&!values['wind-path']&&!values['warning-angles'])||
  (traceAlternate&&values.meter&&values['wind-path']&&!values.secondary&&
    !values['slam-handoff']&&!values['warning-angles']),
  'Expected full, aligned --meter or passive alternation with --meter --wind-path');
const windPath=!!values['wind-path'];
assert(!windPath||values.warnings,'Wind path requires --warnings');
const warningAngles=!!values['warning-angles'];
assert(!warningAngles||values.warnings,'Warning angles require --warnings');
const slamHandoff=!!values['slam-handoff'];
assert(!slamHandoff||(values.warnings&&!values.secondary),
  'Slam handoff requires --warnings and excludes --secondary');
const slamDodgeOnly=!!values['slam-dodge-only'];
assert(!slamDodgeOnly||(filter==='full'&&values.warnings&&!values.secondary&&!slamHandoff),
  'Explicit Slam response requires full --warnings without secondary or Slam handoff');
const dodgeHint=!!values['dodge-hint'];
assert(!dodgeHint||(filter==='full'&&values.warnings&&!values.secondary),
  'Dodge hint requires full with --warnings and primary Sweep timing');
const delay=values['defense-ms'];
assert(!values.secondary||values.warnings,'Secondary response requires --warnings');
const defenseMs=delay===undefined?400:Number(delay);
if(delay!==undefined){
  assert(filter==='full'||filter==='aligned'||alternates.includes(filter),
    'Defense timing requires full, aligned, alternateBlock or alternateDodge');
  assert(/^[1-9]\d{0,3}$/.test(delay)&&defenseMs<=1000&&defenseMs%frameMs===0,
    'Expected a positive whole number of frames up to 1000 ms');
}
// From the attempted dodge input, regardless of whether stamina permits it.
const approach=values['approach-ms'];
const approachMs=approach===undefined?280:Number(approach);
if(approach!==undefined){
  assert(filter==='full','Approach timing requires the full policy');
  assert(/^[1-9]\d{0,3}$/.test(approach)&&approachMs<=1000&&approachMs%frameMs===0,
    'Expected a positive whole number of frames up to 1000 ms');
}
const clearDelay=values['clear-stop-ms'];
const clearStopMs=Number(clearDelay);
if(clearDelay!==undefined){
  assert(filter==='full'&&values.warnings,'Clear stop requires full with --warnings');
  assert(/^(0|[1-9]\d{0,3})$/.test(clearDelay)&&clearStopMs<=1000&&clearStopMs%frameMs===0,
    'Expected a whole number of frames from 0 to 1000 ms');
}
const guardDelay=values['guard-ms'];
const guardMs=guardDelay===undefined?defenseMs:Number(guardDelay);
const retryCounter=!!values['retry-counter'];
assert(filter==='full'||(guardDelay===undefined&&!retryCounter),
  'Guard timing and counter retry require the full policy');
if(guardDelay!==undefined)
  assert(/^[1-9]\d{0,3}$/.test(guardDelay)&&guardMs<=1000&&guardMs%frameMs===0,
    'Expected a positive whole number of frames up to 1000 ms');
const html=fs.readFileSync(file);
const sha256=crypto.createHash('sha256').update(html).digest('hex');

// Read once before launching Chromium. Only the ordered button edges survive validation.
function loadTape(file){
  const rows=fs.readFileSync(file,'utf8').trim().split(/\r?\n/).map(line=>JSON.parse(line));
  assert.equal(rows.length,4,'Expected one aligned trial per fixture and device');
  const sourceSeed=rows[0].seed,tracks=new Map();
  assert(Number.isInteger(sourceSeed)&&sourceSeed>=0&&sourceSeed<=0xffffffff);
  for(const row of rows){
    assert(row.seed===sourceSeed&&row.sha256===sha256&&row.frameMs===frameMs&&row.policy==='aligned',
      'Source seed, build, frame or policy mismatch');
    assert(typeof row.followTarget?.cleared==='boolean'&&Array.isArray(row.followTarget.secondary)&&
      row.setup===undefined&&(row.sprint===undefined?false:row.sprint)===!!values.sprint,
      'Source needs --follow-target and matching stamina and sprint settings');
    assert(['solo','room'].includes(row.fixture)&&['keyboard','touch'].includes(row.input));
    if(row.viewport!==undefined)assert.deepEqual(row.viewport,row.input==='touch'?[640,280]:[960,540]);
    const key=row.fixture+'/'+row.input;
    assert(!tracks.has(key),'Repeated source fixture and device');
    assert(Array.isArray(row.controls)&&row.controls.length,'Missing recorded controls');
    const end=row.end?.ms;
    assert(Number.isInteger(end)&&end>0&&end<=30000&&end%frameMs===0,'Invalid source duration');
    assert(row.outcome==='kill'||row.outcome==='death'||(row.outcome==='timeout'&&end===30000));
    const presses=new Set();
    let last=0,held=null;
    const track=row.controls.map(({ms,cmd,on})=>{
      assert(Number.isInteger(ms)&&last<=ms&&ms<=end&&ms%frameMs===0,'Invalid source time');
      assert(['attack','guard','dodge','forward'].includes(cmd)&&typeof on==='boolean');
      assert.equal(held,on?null:cmd,'Overlapping or unmatched control');
      if(ms!==last)presses.clear();
      if(on){
        assert(ms<end&&!presses.has(cmd),'Duplicate or terminal source press');
        presses.add(cmd);
      }else if(cmd==='attack'||cmd==='dodge')assert(ms===last,'Expected a tap');
      last=ms;
      held=on?cmd:null;
      return Object.freeze({ms,cmd,on});
    });
    assert.equal(held,null,'Unreleased source control');
    tracks.set(key,Object.freeze(track));
  }
  return {sourceSeed,tracks};
}
const tape=playback?loadTape(values.tape):null;

// Reactive controllers use the visible warning and target panel.
function install(seed,reportRolls){
  let world,view;
  Object.defineProperty(window,'MacarWorld',{get:()=>world,set(v){
    world=v;
    v.Expedition=class extends v.Expedition{
      constructor(book,state){
        let value=seed;
        const next=()=>(Math.imul(1664525,value)+1013904223)>>>0;
        super(book,state,()=>{
          value=next();
          return value/4294967296;
        });
        // Preview the next seeded face without advancing the stream.
        if(reportRolls)this.previewD20=()=>1+Math.floor(next()/4294967296*20);
      }
    };
  }});
  Object.defineProperty(window,'MacarView',{get:()=>view,set(v){
    view=v;
    const render=v.render;
    v.render=function(game,...args){
      window.observedGame=game;
      return render.call(this,game,...args);
    };
  }});
  const raf=requestAnimationFrame.bind(window);
  window.requestAnimationFrame=fn=>fn.name==='frame'?(window.step=fn,1):raf(fn);
}

function observe({reloadCredit,reportProgress,company,windPath,slamDodgeOnly,stopOnClear,reportMeter,fixture,frameMs,reportStamina,reportRolls,sources,warnings,warningAngles,alignedWarnings,meterHandoff,useNotice,readSecondary,slamHandoff,dodgeHint,maskAttack,aligned,followTarget,depleted,contacts,grips,gauntlets,openings}){
  const g=window.observedGame,target=g.locked;
  if(!target?.chapelDuel||g.mobs.length!==1)throw Error('Expected locked solo practice');
  if(fixture==='room'){
    const room=g.floor.foes[target.ix];
    if(room.length!==2||!room.includes(target))throw Error('Unexpected Chapel population');
    g.mobs=room.slice();
  }
  // Awaken one brother in this disposable practice context. Let the game
  // place the guide and manage all subsequent formation and combat updates.
  if(company){
    if(fixture!=='room'||g.livingKin().length||g.s.party[1].hp<=0)throw Error('Unexpected party');
    g.s.party[1].up=true;
    g.chooseScout(1);
    if(g.company.length!==1)throw Error('Expected one deployed spirit');
  }
  // Exercise the ordinary cooldown and regeneration after a full spend.
  if(depleted&&(g.p.stamina!==100||!g.spend(100)||g.p.stamina!==0))
    throw Error('Could not start with depleted stamina');
  const actors=g.mobs.slice(),initialKills=g.s.kills,initialXp=g.s.xp;
  const combat=[],events=[],cues=[],receive=g.receive;
  // Keep trusted stick timestamps behind staged frames even on slow hosts.
  let ms=0,now=performance.now()+3600000,minimum=g.p.stamina,checkpoint=null;
  const who=m=>m===target?'target':'other';
  g.receive=function(m,...args){
    const before=company?g.s.party.map(p=>p.hp):null;
    const deployed=company&&g.s.scout===1&&g.s.party[1].up&&before[1]>0&&
      !g.revivals.some(a=>a.origin===1)&&g.company.some(a=>a.ally===1||a.art==='pordoom');
    const move=m.attack,hp=g.s.party[0].hp,result=receive.call(this,m,...args);
    const event={ms,kind:'incoming',source:who(m),result,taken:hp-g.s.party[0].hp};
    if(company)Object.assign(event,{before,after:g.s.party.map(p=>p.hp),deployed,move,ranged:!!args[0]});
    combat.push(event);
    return result;
  };
  for(const type of ['keydown','keyup','pointerdown','pointerup','pointercancel']){
    addEventListener(type,e=>events.push([ms,type,e.isTrusted,e.key||e.target.closest('button')?.dataset.cmd||'forward']),true);
  }
  // Observe actual commitments independently of trusted input attempts.
  const strike=g.strike,dodge=g.dodge,melee=g.meleeStep;
  // Input delivery does not guarantee that the game spent stamina.
  const stamina={attempts:[],contacts:[]};
  if(reportStamina){
    const contact=g.chapelContact;
    if(typeof contact!=='function')throw Error('Expected Chapel defense resolution');
    g.chapelContact=function(m,...args){
      const result=contact.call(this,m,...args);
      if(m===target)stamina.contacts.push({ms,move:m.attack,result:m.outcome,
        guard:m.skeletonGuard,window:m.counterWindow??0,sweep:!!m.caughtSweep,slam:!!m.evadedSlam});
      return result;
    };
  }
  const feedback=[];
  let earned=null;
  function recordCredit(){
    const c=stamina.contacts.at(-1);
    if(!c||c.ms!==ms)return;
    // Infer credit from what actually connected, independently of save fields.
    const defended=c.move==='Sweep'?['block','parry'].includes(c.result):
      c.move==='Slam'&&c.result==='dodge';
    const lostCredit=!defended&&earned!==null;
    const open=defended&&earned!==null&&earned!==c.move;
    earned=defended&&!open?c.move:null;
    if(c.sweep!==(earned==='Sweep')||c.slam!==(earned==='Slam')||c.guard!==!open||
      (open?!(c.window>=1.6-frameMs/1000-1e-9&&c.window<=1.6):c.window!==0))
      throw Error('Unexpected defense credit at '+ms);
    const notice=visible('#notice'),opening=visible('#focus > .warn.opening');
    // The visible helper suppresses all dialogs. Confirm the actual defeat
    // screen before classifying a blank notice as a terminal contact.
    const dialog=document.querySelector('dialog[open]');
    const defeat=!!g.s.dead&&dialog?.matches('#modal.dead')&&
      dialog.querySelector('#dialog-title')?.textContent.trim()==='The Stone calls you home';
    if((dialog||g.s.dead)&&!defeat)throw Error('Unexpected dialog or death state at '+ms);
    const expected=c.window?'Guard open · Counter now':c.sweep?'Sweep defended · Read the blade':
      c.slam?'Heavy dodged · Read the blade':'';
    if(!defeat&&expected&&!notice.includes(expected))throw Error('Missing feedback at '+ms+': '+notice);
    if(!c.window&&(opening.includes('Guard open · Counter')||notice.includes('Guard open · Counter')))
      throw Error('Premature counter at '+ms);
    if(!defended&&['Sweep defended','Heavy dodged'].some(text=>notice.includes(text)))
      throw Error('Stale defense feedback at '+ms+': '+notice);
    const entry={ms,notice,opening,lostCredit,defeat:!!defeat};
    feedback.push(entry);
    if(defeat||(!c.sweep&&!c.slam&&!c.window))return;
    const snapshot=JSON.stringify(g.saveSnapshot());
    const restore=changes=>{
      const state=JSON.parse(snapshot);
      const actor=state.floors[state.n].foes[target.ix].find(m=>m.chapelDuel);
      Object.assign(actor,changes);
      const restored=new window.MacarWorld.Expedition(window.MACAR_BOOK,state);
      const m=restored.mobs.find(m=>m.chapelDuel);
      if(!m)throw Error('Missing restored opponent');
      return [m.caughtSweep,m.evadedSlam,m.counterWindow,m.skeletonGuard];
    };
    entry.restored=restore({});
    if(JSON.stringify(entry.restored)!==JSON.stringify([c.sweep,c.slam,c.window,c.guard]))
      throw Error('Defense changed across restore');
    if(feedback.some(e=>e.invalid))return;
    entry.invalid=[
      restore({caughtSweep:'true',evadedSlam:1,counterWindow:0}),
      restore({caughtSweep:true,evadedSlam:true,counterWindow:0}),
      restore({caughtSweep:true,evadedSlam:false,counterWindow:.8}),
      restore({caughtSweep:false,evadedSlam:true,counterWindow:1.61})
    ];
    const reset=[false,false,0,true];
    if(JSON.stringify(entry.invalid)!==JSON.stringify([reset,reset,[false,false,.8,false],[false,true,0,true]]))
      throw Error('Invalid saved defense accepted');
  }
  const resolutions=[];
  const rolls=[];
  let tracked,activeBlow;
  if(reportRolls){
    const blow=g.blow,roll=g.roll;
    g.blow=function(i,foe,...args){
      const previous=activeBlow;
      activeBlow=i===0&&tracked?.roll?{aim:who(foe),d20:[]}:null;
      if(activeBlow)tracked.roll.blows.push(activeBlow);
      try{return blow.call(this,i,foe,...args)}
      finally{activeBlow=previous}
    };
    g.roll=function(sides){
      const value=roll.call(this,sides);
      if(activeBlow&&sides===20)activeBlow.d20.push(value);
      return value;
    };
  }
  function resolve(result,damage=0,output=resolutions,rollOutput=rolls){
    if(!tracked)throw Error('Untracked strike');
    const {attack,startMs}=tracked;
    const aim=attack.target?who(attack.target):'none';
    output.push({startMs,ms,aim,result,damage});
    if(reportRolls)rollOutput.push({startMs,ms,aim,counter:!!attack.chapelCounter,...tracked.roll});
    if(result!=='pending')tracked=null;
  }
  function checkInterrupted(){
    // A lethal incoming hit can clear the strike before meleeStep runs.
    if(tracked&&tracked.attack!==g.pendingStrike)resolve('cancel');
  }
  const counterPath=[];
  function sampleCounter(phase,attack){
    const opening=phase==='step'?windows.at(-1):readOpening();
    const dx=target.x-g.p.x,dy=target.y-g.p.y;
    const delta=Math.atan2(dx,-dy)-g.p.yaw,distance=Math.hypot(dx,dy);
    counterPath.push({ms,phase,window:target.counterWindow??0,stagger:target.stagger??0,
      distance,pitchOffset:g.pitchOffset(target,distance),strikeDelay:g.strikeDelay,
      offset:Math.atan2(Math.sin(delta),Math.cos(delta)),
      player:[g.p.x,g.p.y],attacker:[target.x,target.y],sight:g.world.clear(g.p,target),
      stamina:g.p.stamina,evade:g.timers.evade,aim:opening.aim,ready:opening.ready,
      ...(phase==='step'?{shown:opening.shown}:{}),
      ...(attack?{locked:attack.target?who(attack.target):'none',counter:!!attack.chapelCounter}:{})});
  }
  g.strike=function(...args){
    if(contacts)checkInterrupted();
    const balance=g.p.stamina;
    if(windPath&&openings)sampleCounter('strike');
    const before=g.pendingStrike,result=strike.apply(this,args),pending=g.pendingStrike;
    if(reportStamina)stamina.attempts.push({ms,action:'strike',before:balance,after:g.p.stamina,
      committed:!!pending&&pending!==before});
    if(contacts&&pending&&pending!==before){
      if(tracked)resolve('cancel');
      tracked={attack:pending,startMs:ms};
      if(reportRolls)tracked.roll={nextD20:null,blows:[]};
    }
    if(pending&&pending!==before)combat.push({ms,kind:'swing',
      aim:pending.target?who(pending.target):'none',counter:!!pending.chapelCounter});
    return result;
  };
  g.dodge=function(...args){
    const balance=g.p.stamina;
    const before=g.timers.evade,result=dodge.apply(this,args);
    if(reportStamina)stamina.attempts.push({ms,action:'dodge',before:balance,after:g.p.stamina,
      committed:!before&&!!g.timers.evade});
    if(!before&&g.timers.evade)combat.push({ms,kind:'evade'});
    return result;
  };
  g.meleeStep=function(...args){
    const before=g.pendingStrike;
    if(contacts)checkInterrupted();
    const actor=before?.target,hp=actor?.hp,guard=g.fx.guardDeflection;
    // Sample immediately before the contact step, never at input time.
    if(reportRolls&&tracked&&before.remaining-args[0]<=1e-9)
      tracked.roll.nextD20=g.previewD20();
    if(windPath&&openings&&before&&before.remaining-args[0]<=1e-9)
      sampleCounter('due',before);
    const result=melee.apply(this,args);
    if(contacts&&before&&!g.pendingStrike){
      // Only an impact consumes the remaining windup. A stun drops it intact.
      const damage=actor?Math.max(0,hp-Math.max(0,actor.hp)):0;
      const blocked=actor&&g.fx.guardDeflection!==guard&&g.fx.guardDeflection?.target===actor;
      if(before.remaining>1e-9)resolve('cancel');
      else if(damage)resolve('hit',damage);
      else resolve(blocked?'guard':'miss');
    }
    if(before&&!g.pendingStrike)combat.push({ms,kind:'contact',deflected:!!g.fx.guardDeflection});
    return result;
  };
  function visible(selector){
    const el=document.querySelector(selector);
    if(!el||document.querySelector('dialog[open]')||
      !el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return '';
    const r=el.getBoundingClientRect();
    if(!r.width||!r.height||r.x<0||r.y<0||r.right>innerWidth||r.bottom>innerHeight)return '';
    const range=document.createRange();
    range.selectNodeContents(el);
    // The trailing windup bar has its own bounds check. Its position
    // does not determine whether the warning text itself is readable.
    const bar=el.querySelector(':scope > i:empty');
    if(bar&&bar===el.lastChild&&el.matches('.warn'))range.setEndBefore(bar);
    for(const line of range.getClientRects()){
      if(line.left<0||line.top<0||line.right>innerWidth||line.bottom>innerHeight)return '';
    }
    return el.innerText.replace(/\s+/g,' ').trim();
  }
  // Only the HUD drives inputs. Keep simulation eligibility in a separate trace.
  const windows=[],warningLayout=[];
  // Geometry can change between eligibility transitions (wrapping, HP loss).
  function measureWarnings(){
    const banner=document.querySelector('#focus > .warn + .warn.opening');
    if(!banner)return;
    const rect=r=>[r.left,r.top,r.right,r.bottom];
    const box=el=>el?.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})
      ?rect(el.getBoundingClientRect()):null;
    const track=document.querySelector('#party .captain .hp:not(.spirit)');
    const lines=[],range=document.createRange();
    const walker=document.createTreeWalker(banner,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      if(!walker.currentNode.data.trim())continue;
      range.selectNodeContents(walker.currentNode);
      for(const r of range.getClientRects())if(r.width&&r.height)lines.push(rect(r));
    }
    warningLayout.push({ms,primary:box(banner.previousElementSibling),banner:box(banner),
      lines,track:box(track),fill:box(track?.querySelector('i'))});
  }
  function readOpening(){
    const aimed=g.maulTarget;
    const aim=aimed?who(aimed):'none';
    const active=target.counterWindow>0;
    const ready=active&&aimed===target&&!g.suspended(target)&&g.canRiposte(target,true);
    return {active,ready,aim};
  }
  function recordOpening(shown,dual){
    const {active,ready,aim}=readOpening();
    const last=windows.at(-1);
    if(last&&last.active===active&&last.ready===ready&&last.aim===aim&&
      last.shown===shown&&last.dual===dual)return;
    windows.push({ms,active,ready,aim,shown,dual});
  }
  // Measure the first warning's painted fraction. A hidden or empty bar
  // gives no evidence of a restart. Advice changes can resize the warning.
  function visibleProgress(selector='#focus .warn',diagnostic){
    function missing(reason,rect){
      if(diagnostic){
        diagnostic.reason=reason;
        if(rect)Object.assign(diagnostic,{width:rect.width,height:rect.height});
      }
      return null;
    }
    const warning=document.querySelector(selector);
    const bar=warning?.querySelector(':scope > i');
    if(!bar)return missing('absent-element');
    if(!bar.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return missing('css-hidden');
    const r=bar.getBoundingClientRect(),w=warning.getBoundingClientRect();
    if(!r.width)return missing('zero-width',r);
    if(!r.height)return missing('zero-height',r);
    if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight)
      return missing('outside-viewport',r);
    if(r.right<=w.left||r.left>=w.right||r.bottom<=w.top||r.top>=w.bottom)
      return missing('disjoint-warning',r);
    return Math.round(100*r.width/w.width);
  }
  // Diagnostic only. Never send attacker identity or text-only changes to play().
  const warningTrace=[],hintTrace=[],path=[];
  const sectors=['Ahead','Front right','Right','Rear right','Behind','Rear left','Left','Front left'];
  function recordWarning(text,move){
    let source=null,threat;
    if(move){
      threat=g.incoming();
      source=threat&&actors.includes(threat.source)&&threat.attack===move&&
        text.startsWith(sectors[threat.sector]+' · '+move+' · ')?who(threat.source):'unknown';
    }
    const previous=warningTrace.at(-1);
    if(!previous||previous.text!==text||previous.source!==source||previous.attackSerial!==attackSerial){
      const entry={ms,serial,attackSerial,text,source};
      // Compare the current simulation with the displayed warning, which can lag a frame.
      if(warningAngles&&move){
        entry.geometry=null;
        if(source!=='unknown'){
          const p=g.p,m=threat.source;
          const angle=Math.atan2(m.x-p.x,p.y-m.y)-p.yaw;
          const offset=Math.atan2(Math.sin(angle),Math.cos(angle));
          entry.geometry={offset,guardable:threat.guardable,seconds:threat.seconds,stamina:p.stamina};
        }
      }
      warningTrace.push(entry);
    }
  }
  // Keep the flank response first. Carry notice across a direct HUD handoff
  // only while sector, move and visible meter remain continuous.
  const secondaryTrace=[];
  const noticeMeters=[];
  let notice=null;
  function noticeKey(text){
    const match=text.match(/^(Ahead|Front right|Right|Rear right|Behind|Rear left|Left|Front left) · (Sweep|Slam) · (Block|Dodge|Parry|Step clear)$/);
    if(!match)return null;
    // The marked Chapel Slam cannot be guarded.
    if(match[2]==='Slam'&&match[3]!=='Dodge'&&match[3]!=='Step clear')return null;
    // A change of instruction is fresh evidence for the Slam-only policy.
    return slamHandoff&&match[2]==='Slam'?text:match[1]+' · '+match[2];
  }
  function noticeStart(text,changed,meter){
    const selector='#focus > .warn.chapel-secondary';
    const label=visible(selector);
    // In the matched timing experiment, only bar continuity matters.
    // Do not consult attack, sector or advice even for the aligned clock.
    const key=meterHandoff?!!label:label.startsWith('Chapel · ')?noticeKey(label.slice('Chapel · '.length)):null;
    const diagnostic=reportMeter&&key?{}:null;
    const bar=key?visibleProgress(selector,diagnostic):null;
    const previous=notice;
    notice=null;
    let start=ms;
    if(key&&bar!==null){
      if(previous?.key===key&&bar>=previous.bar)start=previous.start;
      notice={key,bar,start};
    }else if(!label&&changed&&previous&&meter!==null&&meter>=previous.bar&&
      (meterHandoff||noticeKey(text)===previous.key)){
      start=previous.start;
    }
    if(secondaryTrace.at(-1)?.label!==label||start<ms&&!notice||
      (previous&&!notice)||(notice&&start===ms&&previous?.start!==ms))
      secondaryTrace.push({ms,label,start});
    // Keep observed continuity distinct from the clock actually used.
    const applied=!useNotice||notice||slamHandoff&&!text.includes(' · Slam · ')?ms:start;
    if(reportMeter&&(label||previous)){
      const sample={ms,label,bar,text,meter,start,applied};
      if(diagnostic&&bar===null)sample.missingBar=diagnostic;
      noticeMeters.push(sample);
    }
    return applied;
  }
  let progress=null,serial=0,attackSerial=0;
  function hud(){
    const text=visible('#focus .warn');
    const counter=text.includes('Guard open · Counter');
    // For alternating defenses, expose only a warning with a progress bar.
    // Do not reveal a change of attack type through the event serial either.
    const meter=text?visibleProgress():null;
    const attack=maskAttack||aligned
      ? (meter!==null?'Attack':'')
      : text.match(/\b(Sweep|Slam)\b/)?.[1];
    const secondary=counter?'':visible('#focus .warn.opening');
    const opening=secondary.includes('Guard open · Counter')?secondary:'';
    const counterShown=counter||!!opening;
    if(openings)recordOpening(counterShown,!!attack&&counterShown);
    const cue=counter?'Counter':attack||'';
    const range=visible('#focus .enemy .numbers span:last-child').match(/([\d.]+) m$/);
    // A second cut can replace the first without a blank frame. Ignore
    // changes to the advice suffix alone (e.g. Block becoming Parry).
    const previous=cues.at(-1);
    const changed=cue!==(previous?.cue??'')||
      (cue&&meter!==null&&progress!==null&&meter<progress);
    if(changed)attackSerial++;
    if(changed||opening!==(previous?.opening??'')){
      // An opening-only change can advance serial without restarting the defense.
      cues.push({ms,cue,text,serial:++serial,...(opening?{opening}:{}),
        ...(reportMeter?{attackSerial,meter,previousMeter:progress}:{})});
    }
    if(sources||warnings)
      recordWarning(text,aligned||maskAttack?text.match(/\b(Sweep|Slam)\b/)?.[1]:attack);
    if(warnings){
      const hint=visible('#hint');
      if(hintTrace.at(-1)?.text!==hint)hintTrace.push({ms,text:hint});
    }
    if(changed||meter!==null)progress=meter;
    // Aligned reads the name only at the same onsets as masked controls.
    const shownMove=aligned&&changed&&cue==='Attack'?text.match(/\b(Sweep|Slam)\b/)?.[1]:undefined;
    // Track the second label even while a Sweep is primary. Only a promoted
    // Slam can inherit that notice in the Slam-only comparison.
    const noticedAt=readSecondary?noticeStart(text,changed&&(!meterHandoff||cue==='Attack'),meter):ms;
    // Sample the primary instruction only on a new attack. A change in
    // stamina or angle during the same windup must not restart the response.
    const explicitDodge=!!dodgeHint&&!!changed&&cue==='Sweep'&&
      /^(?:Ahead|Front right|Right|Rear right|Behind|Rear left|Left|Front left) · Sweep · Dodge$/.test(text);
    const clear=stopOnClear&&!!attack&&text.endsWith(' · Stay clear');
    const slamDodge=slamDodgeOnly&&cue==='Slam'&&text.endsWith(' · Slam · Dodge');
    // Preserve the decision boundary even if a press changes the HUD at this same ms.
    const warningIndex=sources||warnings?warningTrace.length-1:undefined;
    return {ms,clear,warningIndex,slamDodge,noticedAt,explicitDodge,cue,serial,attackSerial,counterShown,shownMove,close:!!range&&Number(range[1])<=1.9};
  }
  function state(){
    return {ms,hp:g.s.party[0].hp,foeHp:Math.max(0,target.hp),stamina:g.p.stamina,
      minimum,kills:g.s.kills-initialKills,xp:g.s.xp-initialXp};
  }
  // Keep tracking the original opponent even if another kill changes the lock.
  const other=followTarget?actors.find(actor=>actor!==target):null;
  const secondary=[];
  const cleared=()=>g.s.chapelDuelCleared===true;
  const outcome=()=>g.s.dead?'death':target.hp<=0?'kill':
    !followTarget&&g.s.kills>initialKills?'other-kill':
    ms>=30000?'timeout':null;
  // Observe the pose even when View reuses the previous canvas bitmap.
  const samples=[];
  let pose;
  if(grips){
    const original=MacarMaul.pose;
    MacarMaul.pose=function(...args){
      pose=original.apply(this,args);
      return pose;
    };
  }
  // Read the finished maul bitmap only. Off-viewport counts do not test HUD occlusion.
  function gauntletPatches(canvas,rig){
    if(rig.opacity!==1)throw Error('Gauntlet color probes require an opaque pose');
    const ctx=canvas.getContext('2d'),box=canvas.getBoundingClientRect();
    const scale=canvas.width/1280,c=Math.cos(rig.angle),s=Math.sin(rig.angle);
    const shown=canvas.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});
    return [-1,1].map((side,index)=>{
      const anchor=rig.grips[index];
      // Mirrored local coordinates. Test leather on the exposed edge of each
      // finger, beyond the highlight and thumb, plus three distinct materials.
      const probes=[
        [36,0,0x8b6b54],[61,0,0x647078],[11,-22,0xb29574],
        ...[0,1,2,3].map(i=>[-11,-20.5+13*i,0x9c8064]),
        [-61,0,null]
      ].map(([x,y,rgb])=>[
        Math.floor(scale*(anchor.x+side*x*c-y*s)),
        Math.floor(scale*(anchor.y+rig.drop+side*x*s+y*c)),rgb]);
      const xs=probes.map(p=>p[0]),ys=probes.map(p=>p[1]);
      const left=Math.min(...xs)-1,top=Math.min(...ys)-1;
      const width=Math.max(...xs)-left+2,height=Math.max(...ys)-top+2;
      const {data}=ctx.getImageData(left,top,width,height);
      let offViewport=0;
      const fractions=probes.map(([cx,cy,rgb])=>{
        let hits=0;
        for(let y=cy-1;y<=cy+1;y++)for(let x=cx-1;x<=cx+1;x++){
          // A clipped sample cannot count even as evidence of transparent space.
          if(x<0||x>=canvas.width||y<0||y>=canvas.height){offViewport++;continue;}
          const X=box.left+(x+.5)*box.width/canvas.width,Y=box.top+(y+.5)*box.height/canvas.height;
          if(!shown||box.width<=0||box.height<=0||X<0||Y<0||X>=innerWidth||Y>=innerHeight)offViewport++;
          const p=((y-top)*width+x-left)*4;
          if(rgb===null?data[p+3]===0:
            data[p+3]>=250&&Math.abs(data[p]-(rgb>>16))<=4&&
            Math.abs(data[p+1]-((rgb>>8)&255))<=4&&Math.abs(data[p+2]-(rgb&255))<=4)hits++;
        }
        return hits/9;
      });
      const [palm,cuff,thumb]=fractions;
      return {palm,cuff,thumb,fingers:fractions.slice(3,7),blank:fractions[7],offViewport};
    });
  }
  function sample(){
    const rig=pose;
    if(!rig)return;
    const evade=g.timers.evade>0,previous=samples.at(-1);
    if(!rig.opacity&&previous?.opacity===0&&previous.phase===rig.phase&&previous.evade===evade)return;
    const canvas=document.getElementById('maul'),box=canvas.getBoundingClientRect();
    const ctx=canvas.getContext('2d'),scale=canvas.width/1280;
    const shown=canvas.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});
    function point(anchor){
      const x=anchor.x*scale,y=(anchor.y+rig.drop)*scale;
      const screenX=box.left+x*box.width/canvas.width,screenY=box.top+y*box.height/canvas.height;
      const inside=x>=0&&x<canvas.width&&y>=0&&y<canvas.height;
      const alpha=inside?ctx.getImageData(Math.floor(x),Math.floor(y),1,1).data[3]:null;
      const inView=inside&&shown&&screenX>=0&&screenX<innerWidth&&screenY>=0&&screenY<innerHeight;
      return {x,y,screenX,screenY,alpha,inView};
    }
    samples.push({ms,phase:rig.phase,evade,opacity:rig.opacity,drop:rig.drop,
      head:point(rig.head),points:rig.grips.map(point),
      ...(gauntlets&&rig.opacity===1?{gauntlets:gauntletPatches(canvas,rig)}:{})});
  }
  window.advance=({until,seen})=>{
    if(performance.now()>=now)throw Error("Wall clock caught up to staged frames");
    const before=hud();
    let next=before;
    minimum=Math.min(minimum,g.p.stamina);
    while(before.serial===seen&&ms<until&&!outcome()){
      const winds=actors.map(a=>a.wind),hp=target.hp,otherHp=other?.hp;
      ms+=frameMs;
      pose=null;
      step(now+=frameMs);
      if(reportProgress){
        recordCredit();
        if(reloadCredit&&feedback.at(-1)?.restored)return {ms,serial:before.serial,sample:feedback.at(-1)};
      }
      if(openings)measureWarnings();
      if(grips)sample();
      if(contacts)checkInterrupted();
      minimum=Math.min(minimum,g.p.stamina);
      for(const [i,a] of actors.entries()){
        if(!winds[i]&&a.wind)combat.push({ms,kind:'wind',source:who(a),move:a.attack});
        if(winds[i]&&!a.wind)combat.push({ms,kind:'resolved',source:who(a),move:a.attack,result:a.outcome});
      }
      if(hp!==target.hp)combat.push({ms,kind:'damage',source:'target',hp:Math.max(0,target.hp)});
      if(otherHp>0&&other.hp<=0)secondary.push({...state(),cleared:cleared()});
      if(ms===6000)checkpoint=state();
      next=hud();
      if(windPath&&openings&&target.counterWindow>0)sampleCounter('step');
      // Sample the original marked attacker even when the primary warning disappears.
      // Keep this out of the controller's return value and omit post-resolution poses.
      if(windPath&&target.wind>0){
        const dx=g.p.x-target.x,dy=g.p.y-target.y;
        const delta=Math.atan2(dx,-dy)-target.aim;
        // Observe both displayed labels after movement. These fields never
        // enter the policy, including when attack names are masked.
        const labels=maskAttack?{shield:g.timers.shield,primary:visible('#focus .warn'),
          secondary:visible('#focus > .warn.chapel-secondary')}:{};
        path.push({ms,...labels,warningIndex:next.warningIndex,move:target.attack,seconds:target.wind,
          player:[g.p.x,g.p.y],attacker:[target.x,target.y],distance:Math.hypot(dx,dy),
          aim:target.aim,offset:Math.atan2(Math.sin(delta),Math.cos(delta)),
          sight:g.world.clear(target,g.p),evade:g.timers.evade});
      }
      if(next.serial!==before.serial||next.close!==before.close||next.clear&&!before.clear||
        next.slamDodge!==before.slamDodge)break;
    }
    return {...next,done:!!outcome()};
  };
  window.nextFrame=()=>step(now+=frameMs);
  // Called only after the official row has been serialized. Never issue new controls.
  window.pendingCounterTrace=()=>{
    const attack=g.pendingStrike;
    if(ms!==30000||outcome()!=='timeout'||!attack?.chapelCounter||attack.target!==target)return null;
    if(tracked?.attack!==attack)throw Error('Untracked pending counter');
    const inputs=events.length,start=tracked.startMs,offset=resolutions.length,trace=[];
    while(ms<30200&&!g.s.dead&&target.hp>0&&tracked?.attack===attack){
      ms+=frameMs;
      step(now+=frameMs);
      minimum=Math.min(minimum,g.p.stamina);
      checkInterrupted();
      trace.push({...state(),cleared:cleared()});
    }
    if(events.length!==inputs)throw Error('Unexpected input after cutoff');
    const contact=resolutions.slice(offset).find(r=>r.startMs===start)??null;
    const roll=rolls.slice(offset).find(r=>r.startMs===start)??null;
    return {trace,contact,roll,inputCount:events.length-inputs};
  };
  window.summary=()=>{
    const row={events,cues,combat,checkpoint,end:state(),outcome:outcome()};
    if(reportProgress)row.feedback=feedback;
    if(company)row.company=1;
    if(reportStamina)row.stamina=stamina;
    if(windPath)row.windPath=path;
    if(windPath&&openings)row.counterPath=counterPath;
    if(sources)row.warnings=warningTrace;
    if(warnings)Object.assign(row,{warnings:warningTrace,hints:hintTrace});
    if(alignedWarnings||meterHandoff)row.secondaryResponse=useNotice;
    if(meterHandoff)row.meterHandoff=true;
    if(readSecondary)row.secondaryTrace=secondaryTrace;
    if(readSecondary&&reportMeter)row.noticeMeters=noticeMeters;
    if(followTarget)row.followTarget={secondary,cleared:cleared()};
    if(contacts){
      checkInterrupted();
      row.resolutions=resolutions.slice();
      if(reportRolls)row.rolls=rolls.slice();
      if(tracked)resolve('pending',0,row.resolutions,row.rolls);
      if(grips)row.grips=samples;
    }
    if(openings){
      row.openings=windows;
      row.viewport=[innerWidth,innerHeight];
      row.warningLayout=warningLayout;
    }
    return row;
  };
  step(now);
  if(openings)measureWarnings();
  if(grips)sample();
}

// Repeat a held defeat via the real menu. Keep the original staged RAF clock,
// but sample the replacement Expedition independently of the first leg.
async function retryTrial(page,touch,frameMs){
  const retry='[data-cmd="retry"]';
  await page.waitForSelector(retry,{visible:true,timeout:4000});
  await page.evaluate(()=>{
    window.defeated=observedGame;
    window.actions=[];
    for(const type of ['pointerdown','pointermove','pointerup','keydown','keyup']){
      addEventListener(type,e=>{
        if(type==='pointermove'&&!e.buttons)return;
        actions.push([type,e.isTrusted,e.key||e.target.closest('[data-cmd]')?.dataset.cmd||'scene']);
      },true);
    }
  });
  if(touch)await page.tap(retry);else await page.click(retry);
  const start=await page.evaluate(()=>{
    nextFrame();
    const g=observedGame;
    if(g===defeated||g.s.dead)throw Error('Retry did not replace the defeated game');
    const marked=g.mobs.filter(m=>m.chapelDuel);
    if(marked.length!==1)throw Error('Missing or ambiguous duel actor');
    window.opponent=marked[0];
    window.isolated=true;
    const frame=nextFrame;
    window.nextFrame=()=>{
      frame();
      isolated&&=g.mobs.length===1&&g.mobs[0]===opponent;
    };
    return {actors:g.mobs.length,locked:g.locked===opponent,hp:g.s.party[0].hp,
      foeHp:opponent.hp,guard:opponent.skeletonGuard,stamina:g.p.stamina,
      progress:!!(opponent.counterWindow||opponent.evadedSlam||opponent.caughtSweep||g.pendingStrike),
      kills:g.s.kills,xp:g.s.xp};
  });
  if(touch){
    await page.touchscreen.touchStart(426,128);
    await page.touchscreen.touchMove(241,128);
    await page.touchscreen.touchEnd();
  }else await page.keyboard.down('ArrowLeft');
  await page.evaluate(n=>{for(let i=0;i<n;i++)nextFrame()},500/frameMs);
  if(!touch)await page.keyboard.up('ArrowLeft');
  const yaw=await page.evaluate(()=>observedGame.p.yaw);
  const track='#focus [data-cmd="lock"]';
  if(touch){
    if(await page.$(track))await page.tap(track);
  }else await page.keyboard.press('z');
  const aim=await page.evaluate(()=>!observedGame.locked?'none':observedGame.locked===opponent?'trial':'other');
  if(touch){
    const point=await page.$eval('[data-cmd="attack"]',b=>{
      const r=b.getBoundingClientRect();
      return [r.x+r.width/2,r.y+r.height/2];
    });
    await page.touchscreen.touchStart(...point);
  }else await page.keyboard.down('1');
  const end=await page.evaluate(dt=>{
    const g=observedGame;
    let ms=500,swung=false;
    while(ms<30000&&!g.s.dead&&!g.s.kills){
      nextFrame();
      ms+=dt;
      swung||=!!g.pendingStrike;
    }
    const outcome=g.s.dead?'death':opponent.hp<=0?'kill':g.s.kills?'other-kill':'timeout';
    return {ms,outcome,swung,isolated,hp:g.s.party[0].hp,foeHp:opponent.hp,
      guard:opponent.skeletonGuard,kills:g.s.kills,xp:g.s.xp};
  },frameMs);
  if(touch)await page.touchscreen.touchEnd();else await page.keyboard.up('1');
  const inputs=await page.evaluate(()=>actions);
  assert(inputs.every(e=>e[1]),'Untrusted retry input');
  assert(inputs.some(([type,,cmd])=>type==='pointerdown'&&cmd==='retry'));
  assert(inputs.some(([type,,cmd])=>touch?type==='pointerdown'&&cmd==='attack':type==='keydown'&&cmd==='1'));
  assert(Math.abs(yaw+1.07)<.1&&end.swung,'Turn or Strike did not register');
  return {start,yaw,aim,inputs,end};
}

const duelURL='https://localhost/first-person.html?duel=chapel&graphicsOnce=software';
// Exercise native dialog activation and a real document reload in one isolated tab.
async function fightAgain(page,seed,activation,errors){
  const touch=activation==='touch',input=touch?'touch':'keyboard';
  await page.goto('https://localhost/storage');
  const saves=await page.evaluate(()=>{
    for(const suffix of ['','.checkpoint','.safe','.recovery','.safe.recovery','.options'])
      localStorage.setItem('legendofmacar.underworld.book1.v2'+suffix,'keep'+suffix);
    return {...localStorage};
  });
  const clicks=[],storage=[];
  page.on('console',msg=>{
    if(msg.text().startsWith('practice-click '))clicks.push(msg.text().slice(15));
    if(msg.text().startsWith('practice-storage '))storage.push(msg.text());
  });
  await page.evaluateOnNewDocument(()=>{
    window.documentId=crypto.randomUUID();
    addEventListener('click',e=>{
      if(e.isTrusted&&e.target.matches('dialog[open] button'))console.log('practice-click '+e.target.innerText.trim());
    },true);
    for(const name of ['getItem','setItem','removeItem','clear','key']){
      const fn=Storage.prototype[name];
      Storage.prototype[name]=function(...args){
        if(this===localStorage)console.log('practice-storage '+name);
        return fn.apply(this,args);
      };
    }
  });
  const button='dialog[open] button';
  async function checkDialog(label){
    await page.waitForFunction((selector,text)=>document.querySelector(selector)?.innerText.trim()===text,
      {timeout:12000},button,label);
    assert(await page.$eval(button,b=>{
      const r=b.getBoundingClientRect();
      return document.querySelectorAll('dialog[open]').length===1&&!document.pointerLockElement&&
        document.activeElement===b&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b;
    }),label+' must have focus and accept pointer input');
  }
  const activate=()=>touch?page.tap(button):activation==='mouse'?page.click(button):page.keyboard.press(activation);
  await page.goto(duelURL,{waitUntil:'domcontentloaded'});
  const rounds=[];
  let previousId;
  for(let round=1;round<=2;round++){
    await checkDialog('Begin duel');
    assert.equal(new URL(page.url()).searchParams.get('duel'),'chapel');
    const id=await page.evaluate(()=>documentId);
    assert.notEqual(id,previousId);
    previousId=id;
    assert.deepEqual(await page.evaluate(()=>{
      const g=observedGame,m=g.locked;
      return [g.mobs.length,g.mobs[0]===m,m.chapelDuel,m.skeletonGuard,m.hp,g.s.party[0].hp,
        g.p.stamina,g.s.kills,g.s.xp,!!(m.caughtSweep||m.evadedSlam||m.counterWindow||g.pendingStrike)];
    }),[1,true,true,true,12,42,100,0,4001,false]);
    await activate();
    const {controls,result}=await play(page,'solo',touch,'full',errors);
    rounds.push({controls,...result});
    if(result.outcome!=='kill'){
      console.log(JSON.stringify({policy:filter,seed,activation,input,frameMs,sha256,rounds}));
      process.exitCode=1;
      return;
    }
    const {combat}=result;
    const counter=combat.findIndex(e=>e.kind==='swing'&&e.aim==='target'&&e.counter);
    assert(counter>0,'Missing committed counter');
    const defended=combat.slice(0,counter).filter(e=>e.kind==='resolved'&&e.source==='target');
    assert(defended.some(e=>e.move==='Sweep'&&['block','parry'].includes(e.result)),'Missing sweep defense');
    assert(defended.some(e=>e.move==='Slam'&&e.result==='dodge'),'Missing heavy dodge');
    assert(combat.slice(counter+1).some(e=>e.kind==='damage'&&e.source==='target'&&e.hp===0));
    // The win callback is scheduled on the frame after lethal contact.
    await page.evaluate(()=>nextFrame());
    await checkDialog('Fight again');
    assert.deepEqual(await page.evaluate(()=>{
      const before=observedGame.time;
      nextFrame();nextFrame();
      return [observedGame.time===before,observedGame.s.kills,observedGame.s.xp];
    }),[true,1,4047]);
    assert.deepEqual(await page.evaluate(()=>({...localStorage})),saves);
    assert.deepEqual(storage,[]);
    assert.deepEqual(errors,[]);
    if(round===1){
      const [response]=await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded',timeout:12000}),activate()]);
      assert(response?.ok(),'Fight again must reload the document');
    }
  }
  assert.deepEqual(clicks,['Begin duel','Fight again','Begin duel']);
  assert.deepEqual(rounds[1],rounds[0]);
  console.log(JSON.stringify({policy:filter,seed,activation,input,frameMs,sha256,clicks,saves:Object.keys(saves).length,rounds}));
}

async function play(page,fixture,touch,policy,errors){
  const aligned=policy==='aligned'||playback;
  const onPress=committed.includes(policy);
  const maskAttack=onPress||alternates.includes(policy);
  let nextBlock=policy==='alternateBlock'||policy==='committedBlock';
  await page.evaluate(observe,{reloadCredit,reportProgress:!!values.progress,company:!!values.company,windPath,slamDodgeOnly,stopOnClear:clearDelay!==undefined,reportMeter:!!values.meter,fixture,frameMs,reportStamina:!!values.stamina,reportRolls:!!values.rolls,sources:!!values.sources,warnings:!!values.warnings,warningAngles,alignedWarnings,meterHandoff,useNotice:!!values.secondary||slamHandoff,readSecondary:meterHandoff||alignedWarnings||!!values.secondary||slamHandoff,slamHandoff,dodgeHint,maskAttack,aligned,followTarget,depleted,contacts:!!(values.contacts||values.grips),grips:!!values.grips,gauntlets:!!values.gauntlets,openings});
  const controls=[],decisions=[],dodgeDecisions=[],keys={guard:'2',attack:'1',dodge:'Space',forward:'w'};
  let s=await page.evaluate(()=>advance({until:0})),held=null;
  async function control(cmd,on){
    assert.equal(held,on?null:cmd);
    if(!touch){
      // A full stick deflection requests a sprint. Keep W itself unmodified on both edges.
      const sprint=values.sprint&&cmd==='forward';
      if(sprint&&!on)await page.keyboard.up('Shift');
      await page.keyboard[on?'down':'up'](keys[cmd]);
      if(sprint&&on)await page.keyboard.down('Shift');
    }
    else if(!on)await page.touchscreen.touchEnd();
    else if(cmd==='forward'){
      await page.touchscreen.touchStart(88,182);
      await page.touchscreen.touchMove(88,124);
    }else{
      const r=await page.$eval('[data-cmd="'+cmd+'"]',el=>{
        const b=el.getBoundingClientRect();
        return [b.x+b.width/2,b.y+b.height/2];
      });
      await page.touchscreen.touchStart(...r);
    }
    // Count a defensive press even if combat later rejects it for stamina.
    if(onPress&&on&&(cmd==='guard'||cmd==='dodge'))nextBlock=!nextBlock;
    controls.push({ms:s.ms,cmd,on,serial:s.serial});
    held=on?cmd:null;
  }
  async function tap(cmd){
    if(held)await control(held,false);
    await control(cmd,true);
    await control(cmd,false);
  }
  const defensive=!['held','tap'].includes(policy);
  let onsetIndex,counterVisible=false,queued=false,lastAttack=0;
  let block,slamAttempted=false;
  let respond=Infinity,strike=Infinity,walk=Infinity,stop=Infinity,last=0;
  if(policy==='held')await control('attack',true);
  if(policy==='tap')strike=0;
  if(tape){
    const edges=tape.tracks.get(fixture+'/'+(touch?'touch':'keyboard'));
    let i=0;
    while(!s.done){
      while(i<edges.length&&edges[i].ms===s.ms){
        await control(edges[i].cmd,edges[i].on);
        i++;
      }
      // After the last input, observe to the normal outcome. Serial only resumes frame stepping.
      const until=i<edges.length?edges[i].ms:30000;
      assert(until>s.ms);
      s=await page.evaluate(t=>advance(t),{until,seen:s.serial});
    }
  }
  while(!tape&&!s.done){
    if(defensive&&s.serial!==last){
      // A secondary Counter label can change while the same windup continues.
      if(s.attackSerial!==lastAttack){
        lastAttack=s.attackSerial;
        if(values.sources)onsetIndex=s.warningIndex;
        slamAttempted=false;
        if(held==='guard')await control('guard',false);
        respond=Infinity;
        if(s.cue==='Sweep'||s.cue==='Slam'||s.cue==='Attack'){
          if(aligned)assert(s.shownMove,'Expected a visible Sweep or Slam at meter onset');
          block=maskAttack?nextBlock:(aligned?s.shownMove:s.cue)==='Sweep'&&!s.explicitDodge;
          if(maskAttack&&!onPress)nextBlock=!nextBlock;
          if(!slamDodgeOnly||s.cue!=='Slam')
            respond=Math.max(s.ms,s.noticedAt+(block?guardMs:defenseMs));
          if(policy==='noBlock'||policy==='noDodge')strike=s.ms+820;
        }
      }
      if(policy==='counterExit'&&counterVisible&&!s.counterShown)strike=s.ms;
      if(s.counterShown&&!counterVisible){
        if(held==='forward')await control('forward',false);
        // A second warning can hide the prompt and then reveal the same opening.
        if(policy==='lateCounter')strike=Math.min(strike,s.ms+1600);
        else if(policy!=='noCounter'&&policy!=='counterExit')strike=s.ms+120;
      }
      // Retry only within the same continuous visible opening.
      if(retryCounter&&!s.counterShown){
        queued=false;
        strike=Infinity;
      }
      counterVisible=s.counterShown;
      last=s.serial;
    }
    // A suffix change can cancel or restart the wait within one visible windup.
    // Never retry an attempted dodge until the attack serial changes.
    if(slamDodgeOnly&&s.cue==='Slam'&&!slamAttempted){
      if(!s.slamDodge)respond=Infinity;
      else if(respond===Infinity)respond=s.ms+defenseMs;
    }
    if(held==='forward'&&(s.close||s.ms>=stop))await control('forward',false);
    if(s.ms>=respond){
      respond=Infinity;
      if(held==='forward')await control('forward',false);
      if(values.sources)decisions.push({ms:s.ms,serial:s.serial,cmd:block?'guard':'dodge',
        onsetIndex,pressIndex:s.warningIndex});
      if(block&&policy!=='noBlock'&&policy!=='skipBlock')await control('guard',true);
      if(!block&&policy!=='noDodge'&&policy!=='skipDodge'){
        if(slamDodgeOnly&&s.cue==='Slam')slamAttempted=true;
        if(values.warnings)dodgeDecisions.push({ms:s.ms,serial:s.serial,
          attackSerial:s.attackSerial,warningIndex:s.warningIndex});
        await tap('dodge');
        walk=s.ms+approachMs;
      }
    }
    if(s.ms>=walk){
      walk=Infinity;
      if(!held&&!s.close&&!s.counterShown){
        await control('forward',true);
        stop=s.ms+800;
      }
    }
    if(queued&&held!=='guard'&&counterVisible){
      strike=s.ms;
      queued=false;
    }
    if(s.ms>=strike){
      if(retryCounter&&held==='guard'&&counterVisible)queued=true;
      strike=policy==='tap'?s.ms+200:Infinity;
      if(held!=='guard'){
        const walking=held==='forward';
        await tap('attack');
        if(walking)await control('forward',true);
      }
    }
    // Only shorten the current approach. A suffix change can prompt
    // a release without restarting the defense or the attack serial.
    if(held==='forward'&&s.clear){
      stop=Math.min(stop,s.ms+clearStopMs);
      if(stop<=s.ms)await control('forward',false);
    }
    const until=Math.min(30000,respond,strike,walk,held==='forward'?stop:Infinity);
    assert(until>s.ms);
    s=await page.evaluate(t=>advance(t),{until,seen:s.serial});
    if(s.sample){
      // This trial ends at the first earned defense. The original observers
      // belong to the old expedition and must not drive the restored game.
      assert(s.sample.restored[0]!==s.sample.restored[1],'expected one defense');
      if(held)await control(held,false);
      await page.evaluate(()=>{window.preGame=observedGame});
      for(const cmd of ['menu','save','menu','load','restore']){
        const sel=(cmd==='menu'?'#tools':'dialog[open]')+' [data-cmd="'+cmd+'"]';
        await page.waitForSelector(sel,{visible:true,timeout:2000});
        if(touch)await page.tap(sel);else await page.click(sel);
      }
      const restored=await page.evaluate(()=>{
        nextFrame();
        const g=observedGame,m=g.locked;
        if(!m||m!==g.mobs[0]||!(m.hp>0))throw Error('Restored lock is not the live opponent');
        return [g!==preGame,g.mobs.length,m?.chapelDuel,m?.caughtSweep,m?.evadedSlam,m?.counterWindow,m?.skeletonGuard];
      });
      assert.deepEqual(restored,[true,1,true,...s.sample.restored]);
      assert.deepEqual(errors,[]);
      return {controls,result:{restored,sample:s.sample,sprint:!!values.sprint}};
    }
  }
  if(held)await control(held,false);
  const {events,...result}=await page.evaluate(()=>summary());
  assert(!reloadCredit,'no partial defense to reload');
  if(values.progress&&!maskedProgress)assert(result.feedback.some(e=>e.invalid),'no earned defense');
  if(pendingCounter)result.extra=await page.evaluate(()=>pendingCounterTrace());
  assert.deepEqual(errors,[]);
  const expected=controls.map(({ms,cmd,on})=>[ms,touch?(on?'pointerdown':'pointerup'):(on?'keydown':'keyup'),
    true,touch?cmd:cmd==='dodge'?' ':keys[cmd]]);
  if(values.sprint){
    result.sprint=true;
    assert.deepEqual(events,expected.flatMap(event=>{
      if(touch||event[3]!==keys.forward)return [event];
      const shift=[event[0],event[1],true,'Shift'];
      return event[1]==='keydown'?[event,shift]:[shift,event];
    }));
  }else assert.deepEqual(events,expected);
  assert(result.outcome);
  if(clearDelay!==undefined)result.clearStopMs=clearStopMs;
  if(approach!==undefined)result.approachMs=approachMs;
  if(guardDelay!==undefined)result.guardMs=guardMs;
  if(retryCounter)result.retryCounter=true;
  if(dodgeHint)result.dodgeHint=true;
  if(slamHandoff)result.slamHandoff=true;
  if(slamDodgeOnly)result.slamDodgeOnly=true;
  if(values.sources)result.decisions=decisions;
  if(values.warnings)result.dodgeDecisions=dodgeDecisions;
  if(tape)Object.assign(result,{sourceSeed:tape.sourceSeed,events});
  return {controls,result};
}

async function trial(browser,seed,fixture,input,policy,duration,windMs,direction){
  const touch=input==='touch',context=await browser.createBrowserContext();
  try{
    const page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const [width,height]=!touch?[960,540]:values.compact?[460,250]:[640,280];
    await page.setViewport({width,height,deviceScaleFactor:1,hasTouch:touch,isMobile:touch});
    if(priority||sidestep||values.grips)await page.emulateMediaFeatures([{name:'prefers-reduced-motion',
      value:values.reduced?'reduce':'no-preference'}]);
    await page.setOfflineMode(true);
    await page.setRequestInterception(true);
    page.on('request',r=>r.isNavigationRequest()?r.respond({contentType:'text/html',body:r.url().endsWith('/storage')?'<title>Storage</title>':html}):r.abort());
    await page.evaluateOnNewDocument(install,seed,!!values.rolls);
    if(again){await fightAgain(page,seed,input,errors);return;}
    await page.goto(duelURL,{waitUntil:'domcontentloaded'});
    const begin='dialog[open] button';
    await page.waitForSelector(begin,{visible:true,timeout:12000});
    if(touch)await page.tap(begin);else await page.click(begin);
    if(deadline||disengage){
      const probe=disengage?require('./disengage.cjs'):require('./deadline.cjs');
      const result=await probe(page,touch,duration,windMs,policy==='disengageDodge');
      assert.deepEqual(errors,[]);
      console.log(JSON.stringify({seed,fixture,input,policy,frameMs,sha256,...result}));
      return;
    }
    if(priority||sidestep){
      const report=priority?await page.evaluate(require('./priority.cjs')):
        await require('./sidestep.cjs')(page,touch,duration,windMs,escape?direction:null);
      assert.deepEqual(errors,[]);
      assert.equal(report.reduced,!!values.reduced);
      console.log(JSON.stringify({seed,fixture,input,policy,frameMs,sha256,width,height,...report}));
      return;
    }
    const {controls,result}=await play(page,fixture,touch,policy,errors);
    if(values.grips){
      result.reduced=await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
      assert.equal(result.reduced,!!values.reduced);
      assert(result.grips.length,'No maul poses observed');
    }
    if(retry){
      if(result.outcome!=='death'){
        console.log(JSON.stringify({seed,fixture,input,policy:filter,frameMs,sha256,controls,...result,replay:null}));
        process.exitCode=1;
        return;
      }
      const replay=await retryTrial(page,touch,frameMs);
      assert.deepEqual(errors,[]);
      console.log(JSON.stringify({seed,fixture,input,policy:filter,frameMs,sha256,controls,...result,replay}));
      const {start,end}=replay;
      if(start.actors!==1||!start.locked||!start.guard||start.progress!==false||start.kills!==0||
        start.hp!==42||start.stamina!==100||start.foeHp!==12||start.xp!==4001||
        replay.aim==='other'||!end.isolated||end.kills!==0||
        end.xp!==start.xp||end.foeHp!==start.foeHp||!end.guard||end.outcome!=='death')process.exitCode=1;
      return;
    }
    console.log(JSON.stringify({seed,fixture,input,policy,frameMs,sha256,...(delay===undefined?{}:{defenseMs}),...(depleted?{setup:'--depleted'}:{}),controls,...result}));
  }finally{await context.close()}
}

(async()=>{
  const browser=await puppeteer.launch({executablePath:process.env.CHROME_PATH,
    args:[...(again?['--disable-webgl']:[]),'--disable-gpu','--disable-component-update','--disable-background-networking',
      '--disk-cache-size=1','--disable-extensions','--mute-audio']});
  try{
    if(again){
      for(const seed of seeds)for(const activation of ['mouse','Enter','Space','touch'])
        await trial(browser,seed,'solo',activation,'full');
      return;
    }
    if(sidestep){
      for(const windMs of directions?[40,180]:escape?[40,60,180,260,270,280]:cutoff?[200,190,210]:[180]){
        for(const duration of [220,200])for(const input of ['keyboard','touch'])
          for(const direction of directions?['neutral','a','d']:['s'])
            await trial(browser,seeds[0],'room',input,filter,duration,windMs,direction);
      }
      return;
    }
    if(disengage){
      for(const priorCredit of [false,true])for(const retreat of [false,true])
        for(const input of ['keyboard','touch'])
          await trial(browser,seeds[0],'solo',input,filter,priorCredit,retreat);
      return;
    }
    if(deadline){
      for(const [windowMs,held] of [[0,false],[199,false],[200,false],[201,false],[500,true]])
        for(const input of ['keyboard','touch'])await trial(browser,seeds[0],'solo',input,filter,windowMs,held);
      return;
    }
    if(priority){
      for(const input of ['keyboard','touch'])await trial(browser,seeds[0],'room',input,filter);
      return;
    }
    const selected=values.comparison?['full',...alternates]:
      filter==='all'?policies:[retry?'held':filter];
    for(const policy of selected)
      for(const seed of seeds)for(const fixture of values.company?['room']:retry?['solo']:['solo','room'])for(const input of ['keyboard','touch'])
        await trial(browser,seed,fixture,input,policy);
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
