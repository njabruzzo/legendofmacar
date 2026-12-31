// Audit the first nonlethal maul stroke through the first cleared bitmap.
// Input is the JSONL from visible.cjs BUNDLE noDodge 50 --seed 404 --grips --reduced.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const [file,option]=process.argv.slice(2);
assert(file&&file!=='--check'&&process.argv.length<=4&&
  (option===undefined||option==='--check'),'Usage: node tools/fgf/fade.cjs TRIALS.jsonl [--check]');

// Independent reference for a 570 ms combat stroke, sampled every 50 ms.
// The shaft and hands should fade together, including where layers overlap.
function expected(elapsed){
  const u=Math.max(0,Math.min(1,elapsed/120,(570-elapsed)/290));
  return u*u*(3-2*u);
}

function inspect(row){
  const {sha256,fixture,input,grips}=row;
  assert(row.reduced===true&&row.policy==='noDodge'&&row.seed===404&&row.frameMs===50&&
    !row.setup,'Expected reduced-motion seed 404 noDodge at 50 ms with normal stamina');
  const hit=row.resolutions[0],start=hit.startMs;
  assert(Number.isInteger(start)&&start>=0&&start%50===0&&hit.ms===start+200&&
    hit.result==='guard'&&hit.aim==='target'&&hit.damage===0,'First stroke must be deflected by the marked opponent');
  assert(row.controls.some(c=>c.ms===start&&c.cmd==='attack'&&c.on===true),'Missing Strike press');
  const swing=row.combat.find(e=>e.kind==='swing');
  const contact=row.combat.find(e=>e.kind==='contact');
  assert(swing?.ms===start&&swing.aim==='target'&&contact?.ms===hit.ms&&contact.deflected===true,
    'First combat events must confirm the deflection');
  assert(Number.isInteger(row.end.ms)&&row.end.ms>=start+600,'Fight ended before recovery');
  const samples=new Map(grips.map(s=>[s.ms,s]));
  assert.equal(samples.size,grips.length,'Duplicate pose time');
  const phases=['windup','windup','release','contact','contact',
    'recovery','recovery','recovery','recovery','recovery','recovery','idle'];
  const frames=[];
  for(let elapsed=50;elapsed<=600;elapsed+=50){
    const pose=samples.get(start+elapsed);
    assert(pose,'Missing pose at +'+elapsed);
    const opacity=expected(elapsed);
    assert(pose.drop===0&&Number.isFinite(pose.opacity)&&Math.abs(pose.opacity-opacity)<1e-6,
      'Unexpected reduced-motion pose at +'+elapsed);
    // A confirmed hit tick can round to the end of the release pose.
    if(elapsed!==200||pose.phase!=='release')
      assert.equal(pose.phase,phases[frames.length],'Unexpected phase at +'+elapsed);
    assert(Array.isArray(pose.points)&&pose.points.length===2,'Expected both grip centers');
    const [upper,lower]=pose.points;
    assert(upper.x!==lower.x||upper.y!==lower.y,'Coincident grip centers');
    const target=Math.round(255*opacity);
    const alpha=pose.points.map(point=>{
      assert(Number.isFinite(point.x)&&Number.isFinite(point.y),'Invalid grip coordinates');
      assert(point.inView===true&&Number.isInteger(point.alpha)&&point.alpha>=0&&point.alpha<=255,
        'Grip unavailable at +'+elapsed);
      return point.alpha;
    });
    // Permit byte rounding only on partial fades.
    const tolerance=target===0||target===255?0:1;
    const mismatch=alpha.some(value=>Math.abs(value-target)>tolerance);
    frames.push({elapsed,phase:pose.phase,target,alpha,mismatch});
  }
  return {sha256,fixture,input,start,frames,mismatches:frames.filter(f=>f.mismatch).length};
}

const pending=new Set(['solo keyboard','solo touch','room keyboard','room touch']);
const reports=[];
for(const line of fs.readFileSync(file,'utf8').split(/\r?\n/)){
  if(!line.trim())continue;
  const row=JSON.parse(line);
  assert(['solo','room'].includes(row.fixture)&&['keyboard','touch'].includes(row.input),'Invalid trial');
  assert(pending.delete(row.fixture+' '+row.input),'Duplicate or unknown trial');
  assert(typeof row.sha256==='string'&&/^[0-9a-f]{64}$/.test(row.sha256),'Invalid standalone hash');
  if(reports.length)assert.equal(row.sha256,reports[0].sha256,'Mixed standalones');
  reports.push(inspect(row));
}
assert.equal(pending.size,0,'Incomplete keyboard and touch trial set');
for(const report of reports)console.log(JSON.stringify(report));
if(option==='--check'&&reports.some(r=>r.mismatches))process.exitCode=1;
