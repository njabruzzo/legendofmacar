'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('./Play'),'utf8');
const helper=source.slice(source.indexOf('  function soundscape(){'),source.indexOf('  async function setAudioActive('));
assert(helper.includes('function soundscape'));
const run=new Function('fixture',`
  let {sound,document,opts,g,air,pan,buses,MacarScore,dist,bearing,noise,droppedCue}=fixture;
  let nextCall=0,drip=4;
  ${helper}
  return {step: soundscape,clock:()=>({nextCall,drip})};
`);
for(const state of ['suspended','interrupted','closed']){
  const calls=[],noises=[],ramps=[],errors=[];
  const fixture={sound:{state,currentTime:1},document:{hidden:false},opts:{sound:true},
    g:{time:10,s:{n:1},area:{},p:{yaw:0},guide:{goal:{dormant:true}}},
    air:{gain:{setTargetAtTime(...args){ramps.push(args);}}},pan:null,
    buses:{ambience:{}},MacarScore:{signal(...args){calls.push(args);}},
    dist:()=>3,bearing:()=>0,noise(...args){noises.push(args);},droppedCue(e){errors.push(e);}};
  const api=run(fixture);
  for(let i=0;i<50;i++){fixture.g.time=10+i;api.step();}
  assert.equal(calls.length,0,state+' must not enqueue navigation calls');
  assert.equal(noises.length,0,state+' must not enqueue drips');
  assert.equal(ramps.length,0,state+' must not enqueue gain automation');
  assert.equal(api.clock().nextCall,0,'Do not consume the navigation cooldown');
  assert.equal(api.clock().drip,4,'Do not consume the drip deadline');
  assert.equal(errors.length,0);
  fixture.sound.state='running';
  api.step();
  assert.equal(calls.length,1,'Resume a fresh call');
  assert.equal(noises.length,1,'Resume a fresh drip');
  assert.equal(ramps.length,1);
  assert.equal(api.clock().nextCall,fixture.g.time+12);
  assert(api.clock().drip>fixture.g.time);
  api.step();
  assert.equal(calls.length,1,'No duplicate cue');
  assert.equal(noises.length,1,'No duplicate drip');
  assert.equal(errors.length,0);
}
console.log('Ambient audio waits for a running device clock and resumes without a backlog.');
