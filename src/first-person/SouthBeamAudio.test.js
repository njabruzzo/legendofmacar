'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(require.resolve('./Play'),'utf8');
const soundscape=source.slice(source.indexOf('  function soundscape(){'),source.indexOf('  async function setAudioActive('));
const chime=source.slice(source.indexOf('  function chime(fx){'),source.indexOf('  const paths='));

function fixture(){
  const calls=[],errors=[];
  const world={
    document:{hidden:false},opts:{sound:true},sound:{state:'running',currentTime:1},
    buses:{effects:{},ambience:{}},nextCall:0,
    g:{time:0,message:'Two quick knocks. One slow.'},
    MacarScore:{signal(...args){calls.push(args);}},
    droppedCue(error){errors.push(error);},
    play(){assert.fail('The beam should use the miner signal only');}
  };
  vm.runInNewContext(soundscape+chime,world);
  return {world,calls,errors,knock:()=>world.chime({knock:true})};
}

// Silent input must not consume the first audible knock.
for(const reason of ['muted','hidden','closed','uninitialized']){
  const {world,calls,errors,knock}=fixture();
  const sound=world.sound;
  if(reason==='muted')world.opts.sound=false;
  if(reason==='hidden')world.document.hidden=true;
  if(reason==='closed')sound.state='closed';
  if(reason==='uninitialized')world.sound=null;
  knock();
  assert.equal(calls.length,0,reason);
  assert.equal(world.nextCall,0,reason);
  world.sound=sound;sound.state='running';world.opts.sound=true;world.document.hidden=false;
  knock();
  assert.deepEqual(calls,[[sound,world.buses.effects,0,0,1]],reason);
  assert.equal(errors.length,0,reason);
}

// Allow the long third stroke to finish before a second Use can sound.
// Delay the ambient brother call separately, without suppressing the caption.
{
  const {world,calls,knock}=fixture();
  for(const t of [1,1.1,1.3,1.7,2.31,2.5]){
    world.g.time=t;
    knock();
    assert.equal(calls.length,t<2.5?1:2,'game time '+t);
    assert.equal(world.g.message,'Two quick knocks. One slow.');
  }
  assert.equal(world.nextCall,14.5);
}

{
  const {world,calls,errors,knock}=fixture();
  Object.assign(world,{air:{gain:{setTargetAtTime(){}}},pan:null,drip:100,dist:()=>3,bearing:()=>0});
  Object.assign(world.g,{time:5,s:{n:1},area:{},p:{yaw:0},guide:{goal:{dormant:true}}});
  world.soundscape();
  assert.equal(calls.length,1);
  assert.equal(calls[0][1],world.buses.ambience);
  world.g.time=5.2;
  knock();
  assert.equal(calls.length,1,'an ambient call must finish before a knock');
  world.g.time=6.4;
  knock();
  assert.equal(calls.length,2);
  assert.equal(calls[1][1],world.buses.effects);
  world.g.time=17;
  world.soundscape();
  assert.equal(calls.length,2,'a knock postpones the next ambient call');
  world.g.time=18.5;
  world.soundscape();
  assert.equal(calls.length,3);
  assert.equal(calls[2][1],world.buses.ambience);
  assert.deepEqual(errors,[]);
}

{
  const {world,calls,errors,knock}=fixture();
  const signal=world.MacarScore.signal,error=Error('voice allocation failed');
  world.MacarScore.signal=()=>{throw error;};
  assert.doesNotThrow(knock);
  assert.deepEqual(errors,[error]);
  assert.equal(world.g.message,'Two quick knocks. One slow.');
  world.MacarScore.signal=signal;
  world.g.time=2;
  knock();
  assert.equal(calls.length,1,'audio recovers after a dropped cue');
}
console.log('South beam signal, repeat suppression and audio recovery passed.');
