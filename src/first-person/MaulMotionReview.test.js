'use strict';
const assert=require('node:assert/strict');
const {fps,frameCount,sampleState,layout,viewports}=require('../../tools/maul-motion-review');
const {pose}=require('./Maul');
assert.equal(fps,60);
assert.equal(frameCount,132);
assert.deepEqual(viewports,[['desktop',560,315],['portrait',390,844]]);
const phases=new Set();
for(let i=0;i<frameCount;i++){
  const state=sampleState(i);
  assert.deepEqual(state,sampleState(i));
  assert(state.blocking>=0&&state.blocking<=1);
  assert(state.remaining>=0&&state.remaining<=.57+1e-9);
  phases.add(pose(state).phase);
}
for(const phase of ['idle','guard','windup','release','contact','recovery'])assert(phases.has(phase),phase);
assert.deepEqual(layout(390,844,true),[-97.5,478.375,487.5,365.625]);
const [x,y,w,h]=layout(560,315,false);
assert(Math.abs(x)<.001&&Math.abs(y)<.001&&Math.abs(w-560)<.001&&Math.abs(h-420)<.001);
console.log('Matched weapon motion protocol passed');

const {profileMaul,timingSummary}=require('../../tools/maul-motion-review');
assert.deepEqual(timingSummary([4,1,3,2]),{frames:4,medianMs:2,p95Ms:4,p99Ms:4,maxMs:4});
let clock=0;const order=[];
const draw=label=>state=>{order.push(label);assert(Number.isFinite(state.time));clock+=label==='A'?2:3;};
const costs=profileMaul({A:draw('A'),B:draw('B')},()=>clock);
assert.deepEqual(costs.canvas,[1280,960]);
assert.equal(costs.rounds,4);
assert.equal(costs.warmupFrames,132);
assert.equal(order.length,132*10);
assert.deepEqual(Array.from({length:10},(_,i)=>order[i*132]),['A','B','A','B','B','A','A','B','B','A']);
assert.equal(costs.builds.A.frames,528);
assert.equal(costs.builds.B.frames,528);
assert.equal(costs.builds.A.p95Ms,2);
assert.equal(costs.builds.B.p95Ms,3);
assert.equal(costs.builds.A.rounds.length,4);
console.log('Alternating native maul timing protocol passed (simulated clock)');

// A changed weapon file must always get the matching motion gate. Do not
// infer changed geometry from a human-authored PR title.
const workflow=require('node:fs').readFileSync(__dirname+'/../../.github/workflows/visual-gauntlet.yml','utf8');
assert(workflow.includes("'src/first-person/Maul.js'"));
assert(workflow.includes("'tools/maul-motion-review.js'"));
assert(workflow.includes('github.event.pull_request.base.sha'),'Use exact PR base');
assert(!workflow.includes('github.event.pull_request.title'),'No title-dependent motion gate');
assert(workflow.includes('node tools/maul-motion-review.js'),'Motion step missing');
assert(workflow.includes('motion-evidence.json'),'Retain measurement evidence separately');
console.log('Maul visual workflow requires matched motion and timing for every triggered capture.');
