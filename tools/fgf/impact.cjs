// Audit one successful four-trial Chapel replay from visible.cjs. See README.md.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');

function handMinimum(hand){
  assert.equal(hand.offViewport,0,'clipped hand');
  assert(Array.isArray(hand.fingers)&&hand.fingers.length===4,'expected four fingers');
  const patches=[hand.palm,hand.cuff,hand.thumb,...hand.fingers,hand.blank];
  const counts=patches.map(f=>f*9);
  assert(patches.every(Number.isFinite)&&counts.every(n=>Number.isInteger(n)&&n>=7&&n<=9),
    'expected at least seven of nine pixels per gauntlet patch');
  return Math.min(...counts);
}

// Reconstruct earned credit from the marked opponent's contacts. Damage from
// the other enemy is not a marked attack resolution.
function checkDefenses(row,startMs,ms){
  const defenses=row.stamina?.contacts;
  assert(Array.isArray(defenses)&&defenses.length>=2,'missing marked defense contacts');
  const target=row.combat.filter(e=>e.source==='target');
  const phases=target.filter(e=>e.kind==='wind'||e.kind==='resolved');
  assert.deepEqual(phases.map(e=>[e.kind,e.ms,e.move,e.result]),defenses.flatMap(e=>[
    ['wind',e.ms-580,e.move,undefined],['resolved',e.ms,e.move,e.result]
  ]),'marked wind or resolution mismatch');
  const incoming=target.filter(e=>e.kind==='incoming');
  assert(incoming.every(h=>defenses.some(e=>e.ms===h.ms&&e.result===h.result)),
    'orphaned incoming result');
  const paid=(a,cost)=>a.committed===true&&Number.isFinite(a.before)&&a.before>=cost&&
    Number.isFinite(a.after)&&Math.abs(a.before-a.after-cost)<1e-8;
  const strikes=row.stamina.attempts.filter(a=>a.action==='strike'&&a.committed);
  assert(strikes.length===1&&strikes[0].ms===startMs&&paid(strikes[0],9),'missing strike spend');
  let sweep=false,slam=false,prior=0;
  for(const e of defenses){
    assert(Number.isSafeInteger(e.ms)&&e.ms>prior&&e.ms%row.frameMs===0,'unordered contact');
    assert(['Sweep','Slam'].includes(e.move)&&['hit','miss','block','parry','dodge','ward'].includes(e.result),
      'unexpected marked contact');
    const received=incoming.filter(h=>h.ms===e.ms);
    // Spatial dodges and misses can resolve without a receive() call.
    assert(received.length<=1&&received.every(h=>h.result===e.result),'incoming result mismatch');
    if(['hit','block','parry'].includes(e.result))assert.equal(received.length,1,'missing incoming');
    if(['dodge','parry'].includes(e.result))assert(received.every(h=>h.taken===0),'damage through defense');
    if(e.move==='Sweep'&&['block','parry'].includes(e.result)){
      // A release at the contact timestamp happens after the simulated step.
      const guard=row.controls.filter(c=>c.cmd==='guard'&&c.ms<e.ms).at(-1);
      assert.equal(guard?.on,true,'Sweep defense without guard');
      sweep=true;
    }else if(e.move==='Slam'&&e.result==='dodge'){
      // A requested roll can be rejected, or expire before the 580 ms windup ends.
      assert(row.stamina.attempts.some(a=>a.action==='dodge'&&paid(a,22)&&
        a.ms%row.frameMs===0&&a.ms<e.ms&&e.ms-a.ms<270&&
        row.controls.some(c=>c.cmd==='dodge'&&c.on===true&&c.ms===a.ms)&&
        row.combat.some(c=>c.kind==='evade'&&c.ms===a.ms)),'missing committed Slam dodge');
      slam=true;
    }else{
      sweep=slam=false;
    }
    const open=sweep&&slam;
    assert.equal(open,e===defenses.at(-1),'expected one opening after both defenses');
    if(open)sweep=slam=false;
    assert.deepEqual([e.sweep,e.slam,e.guard],[sweep,slam,!open],'incorrect defense credit or guard');
    if(open){
      // The 1.6 s window loses any remainder of the contact step.
      assert(Number.isFinite(e.window)&&e.window<=1.6&&e.window>=1.6-row.frameMs/1000-1e-9);
      assert(e.ms<=startMs&&ms<e.ms+1000*e.window,'counter outside opening');
      assert(row.openings.some(o=>o.active&&o.ready&&o.shown&&o.aim==='target'&&
        e.ms<=o.ms&&o.ms<=startMs),'missing visible counter opportunity');
    }else assert.equal(e.window,0,'early counter window');
    prior=e.ms;
  }
}

function impact(row){
  assert.equal(row.policy,'full');
  assert.equal(row.outcome,'kill');
  assert(Number.isFinite(row.end.hp)&&row.end.hp>0);
  assert.deepEqual([row.end.foeHp,row.end.kills,row.end.xp,row.followTarget.cleared],[0,1,46,true]);
  assert.equal(row.resolutions.length,1,'expected one decisive strike');
  assert.equal(row.rolls.length,1);
  const [hit]=row.resolutions,[roll]=row.rolls;
  const {startMs,ms,aim}=hit;
  assert(Number.isSafeInteger(startMs)&&startMs>=0&&ms===startMs+200&&ms===row.end.ms,
    'expected a terminal hit 200 ms after commitment');
  assert.equal(aim,'target');
  assert.equal(hit.result,'hit');
  assert.equal(hit.damage,12);
  assert.deepEqual([roll.startMs,roll.ms,roll.aim,roll.counter,roll.blows],
    [startMs,ms,aim,true,[]],'expected matching counter without a normal attack roll');

  assert.equal(startMs%row.frameMs,0);
  const attacks=row.controls.filter(e=>e.cmd==='attack'&&e.on===true);
  assert.deepEqual(attacks.map(e=>e.ms),[startMs]);
  checkDefenses(row,startMs,ms);

  const swings=row.combat.filter(e=>e.kind==='swing');
  assert.equal(swings.length,1);
  const [swing]=swings;
  assert.deepEqual([swing.ms,swing.aim,swing.counter],[startMs,aim,true]);
  assert.deepEqual(row.combat.filter(e=>e.kind==='contact'||e.kind==='damage'),[
    {ms,kind:'contact',deflected:false},{ms,kind:'damage',source:'target',hp:0}
  ]);

  const frames=row.grips.filter(frame=>frame.ms===ms);
  assert.equal(frames.length,1,'expected one pose at resolution, no interpolation');
  const [pose]=frames;
  assert.equal(pose.phase,'contact');
  assert.equal(pose.opacity,1);
  assert.equal(pose.points.length,2);
  assert.equal(pose.gauntlets?.length,2,'missing painted hands');
  const [width,height]=row.viewport;
  assert([width,height].every(n=>Number.isSafeInteger(n)&&n>0));
  for(const p of [pose.head,...pose.points]){
    assert(p.inView===true&&p.alpha===255,'unpainted or clipped anchor');
    assert([p.x,p.y,p.screenX,p.screenY].every(Number.isFinite));
    assert(p.x>=0&&p.y>=0);
    assert(p.screenX>=0&&p.screenX<width&&p.screenY>=0&&p.screenY<height);
  }
  const [upper,lower]=pose.points;
  for(const [canvas,screen] of [['x','screenX'],['y','screenY']]){
    assert.equal(Math.sign(lower[canvas]-upper[canvas]),Math.sign(lower[screen]-upper[screen]),
      'mirrored grip projection');
  }
  const gap=Math.hypot(lower.screenX-upper.screenX,lower.screenY-upper.screenY);
  // Maul.pose places head and grips at -390, -215 and -100 along the shaft.
  // Check the directed vectors in both projections, independent of canvas scale.
  for(const [x,y] of [['x','y'],['screenX','screenY']]){
    const span=Math.hypot(lower[x]-upper[x],lower[y]-upper[y]);
    assert(span>=1,'indistinguishable grips');
    for(const axis of [x,y]){
      const expected=(lower[axis]-upper[axis])*175/115;
      assert(Math.abs(upper[axis]-pose.head[axis]-expected)<1e-6,'shaft alignment');
    }
  }
  return {fixture:row.fixture,input:row.input,ms,gapCssPx:gap,
    minimumMatches:pose.gauntlets.map(handMinimum)};
}

function audit(rows){
  assert.equal(rows.length,4,'supply one seed and motion preference per run');
  const {seed,sha256,frameMs,reduced}=rows[0];
  assert(Number.isSafeInteger(seed)&&seed>=0&&seed<=0xffffffff&&typeof sha256==='string'&&/^[a-f0-9]{64}$/.test(sha256));
  assert.equal(frameMs,20);
  assert.equal(typeof reduced,'boolean');
  const expected=new Set(['solo/keyboard','solo/touch','room/keyboard','room/touch']);
  const contacts=rows.map(row=>{
    const key=row.fixture+'/'+row.input;
    assert(expected.delete(key),'duplicate or unexpected trial '+key);
    assert.deepEqual([row.seed,row.sha256,row.frameMs,row.reduced],[seed,sha256,frameMs,reduced]);
    try{return impact(row)}catch(error){throw new Error(key+' '+error.message)}
  });
  return {seed,sha256,frameMs,reduced,contacts};
}

const rows=fs.readFileSync(0,'utf8').trim().split(/\r?\n/).map(line=>JSON.parse(line));
console.log(JSON.stringify(audit(rows)));
