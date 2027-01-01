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
  const defenses=row.stamina?.contacts;
  assert(Array.isArray(defenses)&&defenses.length>=2,'missing marked defense contacts');
  assert(defenses.every((e,i)=>Number.isSafeInteger(e.ms)&&e.ms>0&&e.ms%row.frameMs===0&&
    (!i||defenses[i-1].ms<e.ms)),'unordered defense contacts');
  const last=defenses.at(-1);
  assert(defenses.slice(0,-1).every(e=>e.guard===true&&e.window===0));
  const previous=defenses.at(-2);
  assert((last.move==='Slam'&&last.result==='dodge'&&previous.sweep===true)||
    (last.move==='Sweep'&&['block','parry'].includes(last.result)&&previous.slam===true),
    'missing complementary defense credit');
  assert(last.guard===false&&Number.isFinite(last.window)&&last.ms<=startMs&&ms<last.ms+1000*last.window);
  assert(row.openings.some(e=>e.ready&&e.shown&&e.aim==='target'&&last.ms<=e.ms&&e.ms<=startMs),
    'missing visible counter opportunity');
  assert(defenses.some(e=>e.move==='Sweep'&&['block','parry'].includes(e.result)&&e.ms<=last.ms));
  assert(defenses.some(e=>e.move==='Slam'&&e.result==='dodge'&&e.ms<=last.ms));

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
