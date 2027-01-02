'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const world=read('Underworld.js'),play=read('Play.js');
const start=world.indexOf('    incoming('),end=world.indexOf('    canLaunchBolt(',start);
const reachExpression=world.match(/const swingReach=(.*);/)[1];
const swingReach=new Function('meleeReach','return '+reachExpression)(()=>2.22);
const incoming=new Function('beforeExpiry','clearBoltPath','angle','bearing','guardArc','venomous','clamp','inSwing','dist','dodgeDuration','swingReach',
  'return ({'+world.slice(start,end).trim()+'}).incoming;')(
  (a,b)=>a<b,()=>true,x=>x,(_,m)=>m.offset||0,Math.PI/3,()=>false,(x,a,b)=>Math.min(b,Math.max(a,x)),(m,p,d,clearance=0,previewReach=0)=>!m.outside||clearance>0&&d<swingReach(m)+clearance+previewReach, m=>m.distance??1,.27,swingReach);
const other={hp:10,wind:.3,duration:.58,attack:'Sweep',offset:Math.PI/2};
const marked={hp:10,wind:.55,duration:.82,attack:'Slam',chapelDuel:true};
const g={p:{yaw:0},mobs:[other,marked],shots:[],timers:{},world:{clear:()=>true},incoming,defenseHint:t=>t.guardable?'Block':'Dodge'};
const lo=play.indexOf('  function chapelWarning('),hi=play.indexOf('  function hud(',lo);
assert.ok(lo>=0&&hi>lo,'Secondary warning helpers are present');
const {chapelWarning,warningChanged,warningMarkup}=new Function('g',play.slice(lo,hi)+'return {chapelWarning,warningChanged,warningMarkup};')(g);
const primary=g.incoming(),secondary=chapelWarning(primary);
assert.equal(primary.source,other,'Earlier flank remains primary');
assert.equal(secondary.source,marked,'Marked attack not hidden by flank');
assert.equal(secondary.guardable,false);
assert.match(warningMarkup(primary,g.defenseHint(primary)),/Right · Sweep · Dodge/);
assert.match(warningMarkup(secondary,g.defenseHint(secondary),true),/Chapel · Ahead · <span class="chapel-action">Slam · Dodge<\/span>/);
assert.match(warningMarkup(secondary,'Dodge',true),/chapel-secondary/);
assert.equal(warningChanged(secondary,secondary,'Dodge'),false);
assert.equal(warningChanged(secondary,null,null),true);
assert.equal(warningChanged(null,secondary,'Dodge'),true);

 // A marked repeat with the same label and actor must refresh the reset meter
 // rather than waiting for the normal progress-only HUD refresh.
 const nearlyDone={...secondary,seconds:.04,progress:.94};
 const repeat={...secondary,seconds:.58,progress:0};
 assert.equal(warningChanged(repeat,nearlyDone,'Dodge'),true);
 assert.equal(warningChanged(nearlyDone,repeat,'Dodge'),false);
 assert.equal(warningChanged({...repeat,seconds:.58+1e-12},repeat,'Dodge'),false);
 const ordinaryEnd={...nearlyDone,source:other},ordinaryRepeat={...repeat,source:other};
 assert.equal(warningChanged(ordinaryRepeat,ordinaryEnd,'Dodge'),false);
marked.attack='Sweep';
const sweep=chapelWarning(primary);
assert.equal(sweep.guardable,true);
assert.equal(warningChanged(sweep,secondary,'Dodge'),true);
assert.match(warningMarkup(sweep,'Block',true),/Chapel · Ahead · <span class="chapel-action">Sweep · Block<\/span>/);
marked.wind=.1;
assert.equal(g.incoming().source,marked);
assert.equal(chapelWarning(g.incoming()),null,'No duplicate when marked is primary');
marked.wind=.55;
g.world.clear=m=>m!==marked;
assert.equal(chapelWarning(g.incoming()),null,'Cover hides secondary exactly as primary');
g.world.clear=()=>true;
g.timers.evade=.7;
assert.equal(g.incoming().source,marked,'A connected marked Sweep still threatens during a roll');
assert.equal(chapelWarning(g.incoming()),null,'Do not duplicate the restored primary cue');
marked.attack='Slam';
assert.equal(g.incoming(),null,'Marked Slam is genuinely evaded');
assert.equal(chapelWarning(g.incoming()),null);
marked.attack='Sweep';
g.timers.evade=0;

// During an active evade, only connected marked melee Sweeps ignore the
// evade-based HUD suppression, matching receive(). Ward/cover and geometry
// remain authoritative, including the source-filtered secondary query.
for(const chapelDuel of [true,false])
for(const attack of ['Sweep','Slam'])
for(const outside of [true,false])
for(const covered of [true,false])
for(const shield of [0,.3])
for(const evade of [0,.12,.27])
for(const wind of [.04,.12,.22]){
  const foe={hp:10,wind,duration:.58,attack,chapelDuel,outside,distance:outside?2.6:1};
  const flank={hp:10,wind:.01,duration:.58,attack:'Sweep',offset:Math.PI/2};
  const fixture={...g,mobs:[foe],timers:{evade,shield},world:{clear:m=>m!==foe||!covered}};
  const contactException=chapelDuel&&attack==='Sweep'&&!outside;
  const eligible=!covered&&wind>=shield&&(!outside||chapelDuel)&&
    (wind>=evade||contactException);
  const label=JSON.stringify({chapelDuel,attack,outside,covered,shield,evade,wind});
  assert.equal(fixture.incoming()?.source??null,eligible?foe:null,'Primary '+label);
  fixture.mobs.push(flank);
  assert.equal(fixture.incoming(foe)?.source??null,eligible?foe:null,'Scoped '+label);
}
console.log('Connected Chapel Sweep warnings match evade protection');

// A nearby marked windup remains readable even while its committed arc misses.
// Actual incoming threats always win priority; cover and distant foes remain hidden.
marked.outside=true;marked.wind=.1;marked.distance=2.6;
assert.equal(g.incoming().source,other,'Actual flank outranks earlier near miss');
const near=chapelWarning(g.incoming());
assert.equal(near.source,marked);
assert.equal(near.outsideSwing,true);
assert.equal(g.incoming(marked).progress,near.progress);
const hintStart=world.indexOf('    defenseHint('),hintEnd=world.indexOf('    guardsAgainst(',hintStart);
const hint=new Function('return ({'+world.slice(hintStart,hintEnd).trim()+'}).defenseHint;')();
assert.equal(hint.call({},near),'Stay clear');

 // A roll does not protect from a connected marked Sweep. The advice must
 // reflect the contact rules, without changing ordinary enemy hints.
const actualHint=new Function('beforeExpiry','guardDelay',
  'return ({'+world.slice(hintStart,hintEnd).trim()+'}).defenseHint;')(
    (a,b)=>a<b,t=>Math.max(t.swing||0,t.stun||0,t.evade||0));
for(const chapelDuel of [false,true])
for(const attack of ['Sweep','Slam'])
for(const guardable of [false,true])
for(const seconds of [.1,.3])
for(const delay of [0,.2])
for(const stamina of [5,50])
for(const canDodge of [false,true])
for(const guarding of [false,true])
for(const parry of [0,.4]){
  const ctx={timers:{swing:delay,parry},p:{stamina},canDodge,guarding,guardCost:()=>10};
  const warning={source:{chapelDuel},attack,spell:false,guardable,seconds,sector:0};
  const blocked=!guardable||seconds<delay;
  const markedSweep=chapelDuel&&attack==='Sweep';
  const expected=blocked?(markedSweep||!canDodge?'Step clear':'Dodge'):
    guarding&&seconds<parry?'Parry':
    stamina<10?(markedSweep||!canDodge?'Step clear':'Dodge'):
    attack==='Slam'&&canDodge?(guarding?'Block or dodge':'Parry or dodge'):'Block';
  assert.equal(actualHint.call(ctx,warning),expected,JSON.stringify({warning,ctx}));
}
console.log('Marked sweep advice respects real protection and guard availability');

assert.match(warningMarkup(near,'Stay clear',true),/Sweep · Stay clear/);
other.wind=0;
assert.equal(g.incoming().source,marked,'Near miss shown alone');
assert.equal(g.incoming().outsideSwing,true);
marked.outside=false;
assert.equal(g.incoming().outsideSwing,undefined,'Reentry restores real warning');
assert.equal(g.incoming().seconds,near.seconds,'Same committed clock');
assert.equal(warningChanged(g.incoming(),near,'Stay clear'),true);
marked.outside=true;marked.distance=3.5;
assert.equal(g.incoming(),null,'Far windup does not warn');
marked.distance=2.6;g.world.clear=()=>false;
assert.equal(g.incoming(),null,'Cover still hides near cue');
g.world.clear=()=>true;g.timers.evade=.2;
assert.equal(g.incoming(),null,'Protected near cue remains suppressed');
g.timers.evade=0;marked.outside=false;marked.wind=.55;other.wind=.3;
other.outside=true;
assert.equal(g.incoming().source,marked,'Ordinary near miss is not shown');
other.outside=false;marked.hp=0;
assert.equal(chapelWarning(g.incoming()),null,'Dead opponent cannot warn');
assert.equal(g.incoming().source,other);
// Exercise the exact contact geometry and contextual range with a fixed aim.
const geometryStart=world.indexOf('  function inSwing('),geometryEnd=world.indexOf('  const boltRadius=',geometryStart);
const inSwing=new Function('swingReach','angle','bearing',world.slice(geometryStart,geometryEnd)+'return inSwing;')(swingReach,x=>x,(_,p)=>p.swingBearing||0);
const exactIncoming=new Function('beforeExpiry','clearBoltPath','angle','bearing','guardArc','venomous','clamp','inSwing','dist','dodgeDuration','swingReach',
  'return ({'+world.slice(start,end).trim()+'}).incoming;')(
  (a,b)=>a<b,()=>true,x=>x,()=>0,Math.PI/3,()=>false,(x,a,b)=>Math.min(b,Math.max(a,x)),inSwing,m=>m.distance,.27,swingReach);
for(const attack of ['Sweep','Slam']){
  const foe={hp:10,wind:.4,duration:.58,attack,aim:0,chapelDuel:true};
  const fixture={...g,p:{yaw:0,swingBearing:0},mobs:[foe],timers:{},incoming:exactIncoming};
  const reach=2.22+(attack==='Slam'?.22:.5);
  const margin=attack==='Slam'?1.5:.75;
  for(const [distance,expected] of [[reach-.001,'contact'],[reach,'context'],[reach+.74,'context'],[reach+margin-.001,'context'],[reach+margin,'none'],[reach+margin+.001,'none']]){
    foe.distance=distance;
    const cue=fixture.incoming();
    assert.equal(cue?cue.outsideSwing?'context':'contact':'none',expected,attack+' distance '+distance);
    if(cue)assert.equal(cue.seconds,.4,'Contact and context use the same committed clock');
  }
  const arc=attack==='Slam'?.41:1.05;
  // A nearby sidestep still gets context, but a sword aimed away does not.
  for(const [distance,offset,expected] of [
    [1,arc-.01,'contact'],[1,arc+.01,'context'],
    [2,arc+.2,'context'],[2,arc+.5,'none'],
    [1,Math.PI,'none'],[reach+.1,arc+.1,'context'],
    [reach+.74,arc+.4,'none'],[reach+margin+.01,0,'none']
  ]){
    foe.distance=distance;fixture.p.swingBearing=offset;
    const cue=fixture.incoming();
    assert.equal(cue?cue.outsideSwing?'context':'contact':'none',expected,attack+' angular clearance '+distance+' '+offset);
  }
  fixture.p.swingBearing=0;
  foe.distance=NaN;
  assert.equal(fixture.incoming(),null,'Invalid distance cannot create an incoming cue');
  foe.distance=reach+margin-.001;foe.chapelDuel=false;
  assert.equal(fixture.incoming(),null,'Ordinary foes retain original range');
  foe.chapelDuel=true;fixture.world={clear:()=>false};
  assert.equal(fixture.incoming(),null,'Context cannot see through cover');
}
console.log('Chapel secondary warning and committed contact-range boundaries passed');

// Compact landscape must not stack the dual cue below the target card.
// This is a stylesheet contract; actual face visibility needs browser captures.
const css=read('screen.css');
const dual=css.slice(css.indexOf('/* Two committed cues'),css.indexOf('/* Keep combat feedback below'));
assert.match(dual, /#focus:has\(> \.enemy \+ \.warn \+ \.chapel-secondary\)\{\s*display:grid;/);
assert.match(dual, /grid-area:1 \/ 1 \/ 3 \/ 2/);
assert.match(dual, /\.enemy \+ \.warn\{grid-row:1\}/);
assert.match(dual, /\.chapel-secondary\{grid-row:2\}/);
assert.match(dual, /--duel-cue-left:max\(50vw - 64px,env\(safe-area-inset-left\) \+ 129px\)/);
assert.match(dual, /--duel-tool-reserve:150px/);
assert.match(dual, /grid-template-columns:var\(--duel-cue-left\) min\(128px,max\(0px,100vw - var\(--hud-right\) - var\(--duel-tool-reserve\) - var\(--duel-cue-left\)\)\)/);
assert.match(dual, /grid-column:2;width:100%;min-width:0/);
assert.match(dual, /margin:0;.*padding:0 3px 3px/);
assert.match(dual, /grid-template-columns:minmax\(0,1fr\) auto;row-gap:2px/);
assert.match(dual, /min-width:0;line-height:1\.2;overflow-wrap:anywhere/);
assert.match(dual, /width:clamp\(58px,min\(16vw,var\(--duel-cue-left\) - max\(4px,env\(safe-area-inset-left\)\) - 74px\),96px\)/);
for(const width of [460,480,540,640,840])for(const leftInset of [0,12,36,44])for(const rightInset of [0,12,36,44]){
  const lane=Math.max(width/2-64,leftInset+129);
  const left=Math.max(4,leftInset);
  const right=Math.max(width*.025,rightInset);
  const toolsLeft=width-right-146;
  const cueWidth=Math.min(128,Math.max(0,width-right-150-lane));
  const card=Math.min(210,lane-left-4);
  const track=Math.max(58,Math.min(width*.16,lane-left-74,96));
  assert.ok(left+card<=lane-4,'target card stays left of both cues');
  assert.ok(lane+cueWidth<=toolsLeft-4,'both cues clear tools by 4px');
  assert.ok(cueWidth>=90,'usable warning width in tested inset range');
  assert.ok(card-track-6>=60,'stats have room beside Track');
}
console.log('Compact dual-warning stylesheet contract passed (not browser layout)');

// Preserve the exact text and progress contract consumed by replay tools.
const plain=html=>html.replace(/<[^>]*>/g,'').trim();
for(const attack of ['Slam','Sweep'])for(let sector=0;sector<8;sector++){
  const cue={attack,sector,progress:.42};
  const response=attack==='Slam'?'Dodge':'Block';
  const full=warningMarkup(cue,response,true),main=warningMarkup(cue,response);
  assert.equal(plain(full),'Chapel · '+plain(main));
  assert.match(full, /<span class="chapel-action">[^<]+<\/span><i style="width:42%"><\/i>/);
  assert.ok(!main.includes('chapel-action'),'Primary cue unchanged');
}
assert.match(dual,/\.chapel-secondary > span\[aria-hidden=true\]\{display:none\}/);
assert.match(dual,/\.chapel-secondary > \.chapel-action\{\s*display:inline-block;font-size:inherit;line-height:inherit;text-wrap:wrap;max-width:100%/);
assert.match(dual,/\.enemy-distance\{\s*white-space:nowrap;overflow-wrap:normal/);
assert.ok(play.includes('class="enemy-distance"'),'Distance value and unit share a nonbreaking wrapper');
console.log('Compact Chapel label grouping contract passed (not browser acceptance)');

assert.match(css,/\.warn \.chapel-action\{font-size:inherit;line-height:inherit\}/,'Secondary text inherits the original type outside compact layouts');

// In the compact rule as well as the default rule, inherit the already scaled
// parent size rather than independently scaling a relative unit a second time.
assert.doesNotMatch(dual,/\.chapel-secondary > \.chapel-action\{[^}]*font-size:1em/);

 
// A marked primary attack must use the compact side lane even when no
// secondary warning exists. Ordinary and dual warning markup stays intact.
for(const attack of ['Slam','Sweep'])for(let sector=0;sector<8;sector++){
  const t={attack,sector,progress:.42};
  const response=attack==='Slam'?'Dodge':'Block';
  const ordinary=warningMarkup({...t,source:other},response);
  const markedPrimary=warningMarkup({...t,source:marked},response);
  assert.equal(markedPrimary,ordinary.replace('class="warn"','class="warn chapel-primary"'));
  assert.ok(!warningMarkup({...t,source:marked},response,true).includes('chapel-primary'));
}
const single='.battle.touch:not(.giant,.matron) #focus:has(> .enemy + .chapel-primary:last-child)';
const paired='.battle.touch:not(.giant,.matron) #focus:has(> .enemy + .warn + .chapel-secondary)';
for(const suffix of ['', ' > .enemy',' > .enemy .numbers',' > .enemy button',' > .warn',' .enemy-distance',' > .enemy + .warn']){
  assert.ok(dual.includes(single+suffix+',\n  '+paired+suffix+'{'),'Lone marked cue shares the side lane: '+suffix);
}
console.log('Compact marked primary contract passed (not browser acceptance)');

// Secondary meter must reserve its own space rather than paint over wrapped text.
assert.match(dual,/\.chapel-secondary > i\{\s*position:static;margin:2px auto 0;transform:none\s*\}/);
console.log('Compact secondary meter flow contract passed (not browser acceptance)');

 
// Narrow paired Chapel cue moves to the right; larger layouts and lone cues
// retain their existing lane. Geometry arithmetic is not a visual verdict.
const rightLane=css.slice(css.indexOf('/* On the narrowest landscape screens'),css.indexOf('/* Keep combat feedback below'));
assert.match(rightLane, /@media \(orientation:landscape\) and \(460px <= width < 640px\) and \(250px <= height < 360px\)/);
assert.ok(rightLane.includes(paired+' > .chapel-secondary{'));
assert.match(rightLane,/translate:calc\(100vw - var\(--hud-right\) - var\(--duel-cue-left\) - 100%\) 48px/);
assert.ok(!rightLane.includes(single));
for(const width of [460,480,540,639])for(const leftInset of [0,12,36,44])for(const rightInset of [0,12,36,44]){
  const lane=Math.max(width/2-64,leftInset+129);
  const right=Math.max(width*.025,rightInset);
  const cueWidth=Math.min(128,Math.max(0,width-right-150-lane));
  const offset=width-right-lane-cueWidth;
  assert.ok(offset>=150,'secondary clears original lane');
  assert.ok(Math.abs(lane+offset+cueWidth-(width-right))<1e-9,'secondary ends at safe right edge');
}
console.log('Narrow paired Chapel cue right lane contract passed (not browser acceptance)');

// The narrow paired cue may coexist with a sole Disarm prompt. The
// more specific override must not affect lone cues or ordinary warnings.
const disarm=paired.replace(' #focus',' #hud:has(#prompt > .disarm:only-child) #focus');
const disarmRule=rightLane.slice(rightLane.indexOf(disarm+' > .chapel-secondary{'));
assert.ok(rightLane.includes(disarm+' > .chapel-secondary{'),'Sole Disarm prompt has scoped override');
assert.match(disarmRule,/^.*\{\s*translate:calc\(100vw - var\(--hud-right\) - var\(--duel-cue-left\) - 100%\) 16px\s*\}/);
assert.ok(rightLane.indexOf(disarm)>rightLane.indexOf(paired+' > .chapel-secondary{'));
assert.equal((rightLane.match(/#hud:has\(#prompt > \.disarm:only-child\)/g)||[]).length,1);
console.log('Narrow paired Disarm clearance contract passed (not browser acceptance)');

// The compact marked primary cue should retain visible body motion behind
// its backing. Keep the ordinary/arcane warning styling and geometry intact.
const backing=css.slice(css.indexOf('/* Keep the committed Chapel sword'),css.indexOf('/* Keep Close accessible'));
assert.match(backing, /@media \(orientation:landscape\) and \(min-width:460px\) and \(250px <= height < 360px\)/);
assert.match(backing, /#focus > \.warn\.chapel-primary:not\(\.arcane\)\{/);
assert.match(backing, /background:linear-gradient\(90deg,transparent,#260e0760 12% 88%,transparent\)/);
assert.match(backing, /text-shadow:0 1px 2px #000,0 0 3px #000/);
// Independent matched visual review rejected both stroke variants.
assert.doesNotMatch(backing, /-webkit-text-stroke\s*:/);
assert.doesNotMatch(backing, /paint-order\s*:/);
assert.doesNotMatch(backing, /(?:^|[;{])\s*(?:width|height|position|translate|opacity|display|margin|padding):/m);
assert.match(css, /\.warn\{[^}]*#260e07ed 12% 88%/);
console.log('Compact marked warning backing contract passed (not human readability)');


// Contextual warnings are HUD-only: they must not pause the simulation on
// checkpoint entry or demand a guard against a committed near miss.
const resumeStart=play.indexOf('  function resumeThreat('),resumeEnd=play.indexOf('  function ringReminder(',resumeStart);
assert.ok(resumeStart>=0&&resumeEnd>resumeStart);
const resume=new Function('g','let resumeHold=99;'+play.slice(resumeStart,resumeEnd)+'return {threat:resumeThreat(),hold:resumeHold};');
const guardStart=play.indexOf('    const lowGuard='),guardEnd=play.indexOf('    const shieldHint=',guardStart);
assert.ok(guardStart>=0&&guardEnd>guardStart);
const guard=new Function('g','p','threat','defense',play.slice(guardStart,guardEnd)+'return {guardHint,urgentGuard};');
for(const guardable of [true,false])for(const seconds of [.1,.2,.3]){
  const actual={source:marked,attack:guardable?'Sweep':'Slam',guardable,seconds};
  const contextual={...actual,outsideSwing:true};
  for(const cue of [actual,contextual,{...actual,source:other},{...actual,spell:true},null]){
    const r=resume({incoming:()=>cue});
    assert.equal(r.threat,cue,'Resume retains the warning object');
    assert.equal(r.hold,cue&&!cue.spell&&!cue.outsideSwing&&seconds<.2?.45:0,'Only an actual imminent melee contact grants the existing resume hold');
  }
  for(const stamina of [0,9,10,42])for(const guarding of [true,false]){
    const stub={guarding,guardCost:()=>10};
    const baseline=guard(stub,{stamina},null,'');
    const got=guard(stub,{stamina},contextual,'Stay clear');
    assert.equal(got.guardHint,baseline.guardHint,'Contextual warning leaves ordinary guard status intact');
    assert.equal(got.urgentGuard,false,'Contextual warning never creates urgent guard advice');
    const live=guard(stub,{stamina},actual,guardable?'Parry':'Dodge');
    assert.equal(live.urgentGuard,guarding&&guardable,'Actual parry urgency unchanged');
  }
}
console.log('Contextual Chapel warning resume and guard isolation passed');


// A nominal 200 ms remaining is not an imminent (<200 ms) attack. Exercise
// the real floating-point countdown, not just an exactly represented literal.
let remaining=.82;
for(let tick=0;tick<62;tick++)remaining-=.01;
assert.ok(remaining<.2&&Math.abs(remaining-.2)<1e-9);
for(const source of [marked,other])for(const guardable of [true,false]){
  for(const [seconds,expected] of [[remaining+.01,0],[.2,0],[remaining,0],[remaining-.01,.45]]){
    const actual={source,attack:guardable?'Sweep':'Slam',guardable,seconds};
    for(const cue of [actual,{...actual,outsideSwing:true},{...actual,spell:true}]){
      const r=resume({incoming:()=>cue});
      assert.equal(r.threat,cue,'Resume preserves the incoming cue');
      assert.equal(r.hold,cue.outsideSwing||cue.spell?0:expected,'Nominal cutoff is stable across countdown and literal values');
    }
  }
}
console.log('Resume countdown boundary passed');

// An extended context-only warning must not erase the ordinary foe's earned
// opening. Keep the actual Chapel warning intact; never offer this hint when
// an actual attack takes priority, the target is unreachable or is the duel foe.
const openingStart=play.indexOf("    let contextualOpening='';");
const openingEnd=play.indexOf("    const lock=",openingStart);
assert.ok(openingStart>=0&&openingEnd>openingStart);
const contextStart=play.indexOf('  function contextualOpeningKind(');
const contextEnd=play.indexOf('  function hud(',contextStart);
assert.ok(contextStart>=0&&contextEnd>contextStart,'Shared contextual opening detection');
const contextHelpers=play.slice(contextStart,contextEnd);
const contextualOpening=new Function('g','threat','target','reachable',
  'let riposteTarget=null,openingTarget=null;'+contextHelpers+play.slice(openingStart,openingEnd)+
  'return {contextualOpening,riposteTarget,openingTarget};');
for(const outsideSwing of [false,true])for(const reachable of [false,true])
for(const duelSource of [false,true])for(const sameTarget of [false,true])
for(const duelTarget of [false,true])for(const riposte of [false,true])
for(const counter of [false,true])for(const recovery of [0,.3]){
  const source={chapelDuel:duelSource},target=sameTarget?source:{chapelDuel:duelTarget,recovery};
  const cue={source,outsideSwing};
  const eligible=outsideSwing&&reachable&&duelSource&&!sameTarget&&!duelTarget;
  const expectedRiposte=eligible&&riposte,expectedOpening=eligible&&!riposte&&counter&&recovery>0;
  const got=contextualOpening({canRiposte:()=>riposte,canCounter:()=>counter},cue,target,reachable);
  assert.equal(got.contextualOpening,expectedRiposte?'Other foe · Riposte':expectedOpening?'Other foe · Opening':'');
  assert.equal(got.riposteTarget,expectedRiposte?target:null);
  assert.equal(got.openingTarget,expectedOpening?target:null);
}
assert.equal(contextualOpening({},null,null,false).contextualOpening,'');
assert.match(play,/const combatHint=g\.guarding\?guardHint:shieldHint\?shieldHint:\s*contextualOpening\?contextualOpening:\s*nearbyOpening\?/);
console.log('Contextual Chapel warning preserves ordinary earned openings');

// A short ordinary opening can begin and expire between the 56 ms HUD ticks.
// Refresh on acquisition, change of target/type and expiry, not on every frame.
const contextChanged=new Function('g','threat','riposteTarget','openingTarget',
  contextHelpers+'return contextualOpeningChanged(threat);');
const a={recovery:.3},b={recovery:.3};
const context={source:marked,outsideSwing:true};
for(const target of [null,a,b,marked])for(const suspended of [true,false])
for(const riposte of [true,false])for(const counter of [true,false])
for(const oldRiposte of [null,a,b])for(const oldOpening of [null,a,b]){
  let scans=0;
  const stub={get maulTarget(){scans++;return target;},suspended:()=>suspended,
    canRiposte:()=>riposte,canCounter:()=>counter};
  const eligible=!!target&&target!==marked&&!suspended;
  const nextRiposte=eligible&&riposte?target:null;
  const nextOpening=eligible&&!riposte&&counter?target:null;
  assert.equal(contextChanged(stub,context,oldRiposte,oldOpening),
    nextRiposte!==oldRiposte||nextOpening!==oldOpening);
  assert.equal(scans,1,'At most one target scan in context detection');
  for(const cue of [null,{...context,outsideSwing:false},{source:other,outsideSwing:true}]){
    scans=0;
    assert.equal(contextChanged(stub,cue,oldRiposte,oldOpening),false);
    assert.equal(scans,0,'No new target scan outside marked context');
  }
}
assert.match(play,/warningChanged\(secondary,shownChapelThreat,shownChapelDefense\)\|\|\s*contextualOpeningChanged\(next\)\|\|chapelOpeningAcquired\(next\)\)hud\(next,undefined,secondary\)/);
console.log('Contextual opening refreshes on eligibility transitions');

// The marked secondary warning only needs one attack source. Do not compute
// contact geometry for other enemies or their projectiles on that hot path.
// Preserve normal unfiltered selection, owned projectiles and ownerless shots.
let meleeProbes=0,boltProbes=0;
const scopedIncoming=new Function('beforeExpiry','clearBoltPath','angle','bearing','guardArc','venomous','clamp','inSwing','dist','dodgeDuration','boltVelocity','boltContact','boltLife','boltEndpoint','boltSource',
  'return ({'+world.slice(start,end).trim()+'}).incoming;')(
  (a,b)=>a<b,()=>true,x=>x,()=>0,Math.PI/3,()=>false,(x,a,b)=>Math.min(b,Math.max(a,x)),
  ()=>true,()=>{meleeProbes++;return 1;},.27,()=>({vx:1,vy:0}),
  b=>{boltProbes++;return b.contact??.1;},3,b=>b,()=>({x:0,y:1}));
const scopedMarked={hp:10,wind:.55,duration:.58,attack:'Slam',chapelDuel:true};
const bystanders=Array.from({length:32},()=>({hp:10,wind:.2,duration:.58,attack:'Sweep'}));
const owned={owner:scopedMarked,life:1,contact:.3};
const stray={life:1,contact:.1};
const unrelatedShots=bystanders.map(owner=>({owner,life:1,contact:.2}));
const scoped={p:{yaw:0},mobs:[...bystanders,scopedMarked],shots:[...unrelatedShots,stray],timers:{},world:{clear:()=>true},incoming:scopedIncoming};
assert.equal(scoped.incoming(scopedMarked).source,scopedMarked);
assert.equal(meleeProbes,1,'Only marked melee geometry evaluated in scoped query');
assert.equal(boltProbes,0,'Unrelated shots skipped in scoped query');
meleeProbes=boltProbes=0;
scoped.shots.push(owned);
assert.equal(scoped.incoming(scopedMarked).source,scopedMarked);
assert.equal(meleeProbes,1);
assert.equal(boltProbes,1,'Owned airborne shot remains eligible');
assert.equal(scoped.incoming(scopedMarked).spell,true);
meleeProbes=boltProbes=0;
assert.equal(scoped.incoming(stray).source,stray);
assert.equal(meleeProbes,0);
assert.equal(boltProbes,1,'Ownerless projectile remains eligible by identity');
meleeProbes=boltProbes=0;
assert.equal(scoped.incoming().source,stray,'Unfiltered earliest impact selection unchanged');
assert.equal(meleeProbes,33);
assert.equal(boltProbes,34);
console.log('Source-scoped warning avoids unrelated geometry');


 // Acquisition matters just as much as expiry when stepping into counter reach.
 const markedOpeningStart=play.indexOf('  function chapelOpeningAcquired(');
 const markedOpeningEnd=play.indexOf('  // Context-only warnings',markedOpeningStart);
 assert.ok(markedOpeningStart>=0&&markedOpeningEnd>markedOpeningStart,'Immediate Chapel opening acquisition helper');
 const markedOpening=new Function('g','threat','riposteTarget',
   play.slice(markedOpeningStart,markedOpeningEnd)+'return chapelOpeningAcquired(threat);');
 for(const chapelDuel of [true,false])for(const hp of [0,10])
 for(const counterWindow of [0,.19,.21,1.6])for(const ready of [true,false]){
   const foe={chapelDuel,hp,counterWindow};
   for(const shown of [null,other,foe])for(const cue of [null,{source:other},{source:foe}]){
     let aimQueries=0;
     const stub={mobs:[other,foe],canRiposte:m=>{assert.equal(m,foe);aimQueries++;return ready;}};
     const shouldQuery=chapelDuel&&hp>0&&counterWindow>0&&shown!==foe&&cue?.source!==foe;
     assert.equal(markedOpening(stub,cue,shown),shouldQuery&&ready);
     assert.equal(aimQueries,Number(shouldQuery),'No aim query outside a new marked opening');
   }
 }
 assert.equal(markedOpening({mobs:[],canRiposte:()=>{throw Error('Unexpected aim query');}},null,null),false);
 assert.match(play,/contextualOpeningChanged\(next\)\|\|chapelOpeningAcquired\(next\)\)hud\(next,undefined,secondary\)/);
 console.log('Earned Chapel counter cue acquires immediately when eligibility changes');


// Explicit crowd selection and a secondary Chapel warning use independent arguments.
const hudSignature=play.match(/  function hud\([^\n]+\)\{/)[0];
const targetSelection=play.match(/    const e=selected!==undefined[^\n]+/)[0];
const hudProbe=new Function('g','chapelWarning','contenders',hudSignature+'\n'+targetSelection+'\nreturn {e,threat,secondary};}\nreturn hud;');
for(const primary of [null,{source:other}])for(const cue of [null,{attack:'Sweep',source:marked},{attack:'Slam',source:marked}])for(const selected of [undefined,null,other,marked]){
  const fallback={id:'fallback'};
  const probe=hudProbe({incoming:()=>primary,encounterTarget:()=>fallback},()=>cue,[]);
  for(const warning of [undefined,{attack:'Explicit'}]){
    const got=probe(undefined,selected,warning);
    assert.equal(got.e,selected===undefined?fallback:selected);
    assert.equal(got.threat,primary);
    assert.equal(got.secondary,warning===undefined?cue:warning);
  }
}
assert.match(play,/hud\(undefined,crowdFoe\)/);
console.log('Crowd selection and Chapel warning arguments stay independent');
