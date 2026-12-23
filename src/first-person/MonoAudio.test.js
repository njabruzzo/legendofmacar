'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
const MacarScore=require('./Score');
const source=require('node:fs').readFileSync(require.resolve('./Play'),'utf8');
const start=source.indexOf('  function ambience('),end=source.indexOf('  function audioStart(',start);
assert.ok(start>=0&&end>start);

// Exercise Play's mixer graph including the real three-tap search signal.
function listen(stereo){
  const sources=[],voices=[];
  const param=()=>({setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
  const node=()=>({frequency:param(),gain:param(),pan:param(),connect(to){this.to=to;return to;},
    disconnect(){this.to=null;},start(){this.started=true;},stop(){}});
  const sound={state:'running',currentTime:1,sampleRate:8000,
    createBuffer:(_,size)=>({getChannelData:()=>new Float32Array(size)}),
    createBufferSource(){const n=node();sources.push(n);return n;},
    createOscillator(){const n=node();voices.push(n);return n;},
    createGain:node,createBiquadFilter:node};
  if(stereo)sound.createStereoPanner=node;
  const buses={ambience:{},effects:{}},opts={sound:true,quiet:true};
  const g={area:{},s:{n:1},time:1,p:{x:0,y:0,yaw:0},guide:{goal:{x:3,y:0,dormant:true}}};
  const ctx={g,MacarScore,sound,buses,opts,document:{hidden:false},dist:()=>3,bearing:()=>Math.PI/2,clamp:v=>v};
  vm.runInNewContext('let air,pan,grain,nextCall=0,drip=4;'+source.slice(start,end),ctx);
  ctx.ambience();ctx.soundscape();ctx.soundscape();
  assert.equal(voices.length,9,'Exactly one brother call with or without a stereo panner');
  assert.equal(sources.length,1);
  const wind=sources[0];
  assert.ok(wind.started&&wind.loop);
  const callOut=voices[0].to.to;
  assert.ok(voices.every(v=>v.started&&v.to.to===callOut));
  assert.equal(stereo?callOut.to:callOut,buses.ambience);
  const airOut=wind.to.to.to;
  assert.equal(stereo?airOut.to:airOut,buses.ambience);

  ctx.noise(.18,2400,.48,-.7);
  assert.equal(sources.length,2,'Spell impact reaches the effects mixer');
  const hit=sources[1],filter=hit.to,gain=filter.to,out=gain.to;
  assert.ok(hit.started);
  assert.equal(stereo?out.to:out,buses.effects);
  if(stereo)assert.equal(out.pan.value,-.7);
  hit.onended();
  assert.ok(!hit.to&&!filter.to&&!gain.to&&(!stereo||!out.to));
  if(stereo)for(const failure of ['create','pan','connect']){
    const broken=node();
    sound.createStereoPanner=()=>{
      if(failure==='create')throw Error(failure);
      if(failure==='pan')Object.defineProperty(broken.pan,'value',{set(){throw Error(failure);}});
      if(failure==='connect')broken.connect=function(bus){this.to=bus;throw Error(failure);};
      return broken;
    };
    ctx.noise(.23,1380,.095);
    const cue=sources.at(-1),lowpass=cue.to;
    assert.ok(cue.started,failure);
    const envelope=lowpass.to;
    assert.equal(envelope.to,buses.effects);
    assert.ok(!broken.to);
    cue.onended();
    assert.ok(!cue.to&&!lowpass.to&&!envelope.to);
  }
  const create=sound.createBufferSource;
  sound.createStereoPanner=node;
  sound.createBufferSource=()=>{
    const cue=create();
    cue.stop=function(time){
      if(time!==undefined){
        this.chain=[this.to,this.to.to,this.to.to.to];
        throw Error('schedule');
      }
      this.stopped=true;
    };
    return cue;
  };
  ctx.noise(.16,710,.84);
  const failed=sources.at(-1);
  assert.ok(failed.started&&failed.stopped&&!failed.onended&&!failed.to);
  assert.ok(failed.chain.every(part=>!part.to));
  const count=sources.length;
  opts.sound=false;g.time=20;
  ctx.noise(.18,2400,.48);ctx.soundscape();
  assert.equal(sources.length,count);assert.equal(voices.length,9);
}
listen(true);listen(false);
console.log('Mono and stereo combat effects, ambience and brother signals follow the mixer and mute.');
