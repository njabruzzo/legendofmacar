'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const vm=require('node:vm');
const {signal}=require('./Score');
const source=require('node:fs').readFileSync(require.resolve('./Play'),'utf8');
const start=source.indexOf('  function ambience('),end=source.indexOf('  function play(',start);
assert.ok(start>=0&&end>start);

// Only the wind panner fails. The next panner should still carry the guide's call.
for(const fault of ['allocation','input','connection','automation']){
  test('Wind panner '+fault+' failure preserves the mixer and first guide call',()=>{
    const voices=[],buses={},levels={ambience:65,music:72,effects:85};
    let attempts=0,closed=0,intervals=0,disconnected=0;
    const param=()=>({setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
    const node=()=>({frequency:param(),gain:param(),pan:param(),connect(to){
      if(fault==='input'&&to===windPan)throw Error('input rejected');
      this.to=to;return to;},
      disconnect(){this.to=null;},start(){this.started=true;},stop(){}});
    const wind=node(),windPan=node(),guidePan=node();
    windPan.disconnect=function(){disconnected++;this.to=null;};
    if(fault==='connection')windPan.connect=()=>{throw Error('connection rejected');};
    if(fault==='automation')windPan.pan.setTargetAtTime=()=>{throw Error('automation rejected');};
    class AudioContext{
      constructor(){this.destination={};this.currentTime=1;this.sampleRate=8000;this.state='running';}
      createGain(){return node();}
      createBiquadFilter(){return node();}
      createBuffer(_,size){return {getChannelData:()=>new Float32Array(size)};}
      createBufferSource(){return wind;}
      createOscillator(){const voice=node();voices.push(voice);return voice;}
      createStereoPanner(){
        if(attempts++)return guidePan;
        if(fault==='allocation')throw Error('allocation rejected');
        return windPan;
      }
      async close(){closed++;}
    }
    const ctx={AudioContext,window:{AudioContext,setInterval(){intervals++;}},document:{hidden:false},
      MacarScore:{signal,create:()=>({})},channels:levels,buses,opts:{sound:true,levels},mix(){},music(){},
      g:{area:{},s:{n:1},time:1,p:{yaw:0},guide:{goal:{dormant:true}}},
      dist:()=>3,bearing:()=>Math.PI/2,console:{warn(){}}};
    vm.runInNewContext('let sound,master,air,pan,grain,score,musicScheduled=false,nextCall=0,drip=100;'+source.slice(start,end),ctx);
    ctx.audioStart();
    assert.equal(closed,0);
    assert.equal(intervals,1);
    ctx.soundscape();
    assert.equal(voices.length,9,'All three taps must start on the first update');
    assert.ok(voices.every(v=>v.started&&v.to.to===guidePan));
    assert.equal(guidePan.to,buses.ambience);
    assert.ok(wind.started&&wind.loop);
    assert.equal(wind.to.to.to,buses.ambience);
    ctx.soundscape();
    assert.equal(voices.length,9,'No duplicate call before cooldown');
    assert.equal(disconnected,fault==='allocation'?0:1);
    assert.ok(buses.ambience.to.to,'Mixer still reaches the destination');
  });
}
