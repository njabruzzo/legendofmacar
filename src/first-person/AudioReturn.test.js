'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');
const flush=()=>new Promise(resolve=>setImmediate(resolve));

async function setup(){
  const contexts=[],tracks=[],gains=[],decoders=[],timers=[];
  const node=()=>({connect(to){return to;}});
  class AudioContext{
    constructor(){
      contexts.push(this);this.state='suspended';this.currentTime=1;this.sampleRate=1000;
    }
    async suspend(){await flush();this.state='suspended';}
    async resume(){await flush();this.state='running';}
    createBuffer(){return {getChannelData:()=>new Float32Array(2000)};}
    createBiquadFilter(){return {...node(),frequency:{}};}
    createGain(){
      const gain={setTargetAtTime(value){this.target=value;}};
      gains.push(gain);
      return {...node(),gain};
    }
    createBufferSource(){
      return {...node(),start(when){if(this.buffer.duration)tracks.push({when,buffer:this.buffer});}};
    }
    decodeAudioData(){
      return new Promise(resolve=>decoders.push(()=>resolve({duration:64,sampleRate:1000,length:64000,
        numberOfChannels:1,getChannelData:()=>{
          const data=new Float32Array(64000);data[1]=.2;return data;
        }})));
    }
  }
  const h=await bootPlay({audio:{AudioContext,atob,MACAR_TRACKS:{'deep-oath':'AA==','iron-host':'AA=='},
    setInterval(fn){timers.push(fn);}}});
  const key=key=>h.listeners.keydown({key,preventDefault(){}});
  const visible=shown=>{h.document.hidden=!shown;h.listeners.visibilitychange();};
  const mute=()=>h.listeners.click({detail:0,target:{closest:()=>({dataset:{cmd:'sound'}})}});
  assert.equal(contexts.length,0,'No audio until a gesture');
  key('w');
  await flush();
  assert.equal(contexts[0].state,'running');
  return {ctx:contexts[0],contexts,tracks,gains,decoders,timers,key,visible,mute,input:h.elements.modal.events.input};
}

test('After an interruption the next input wakes the same audio context',async()=>{
  const {ctx,key,contexts}=await setup();
  ctx.state='interrupted';
  key('w');
  await flush();
  assert.equal(ctx.state,'running');
  assert.equal(contexts.length,1);
});

test('Deferred decoding, mute and returning to the tab preserve a single synchronized score',async()=>{
  const {ctx,contexts,tracks,gains,decoders,timers,visible,key,mute}=await setup();
  assert.equal(decoders.length,2);
  decoders[1]();mute();visible(false);
  await flush();
  decoders[0]();
  await flush();
  assert.equal(ctx.state,'suspended');
  assert.equal(gains[0].target,0);
  visible(true);
  await flush();
  assert.equal(ctx.state,'suspended','Remain muted on return');
  mute();
  await flush();
  assert.equal(ctx.state,'running');
  assert.ok(gains[0].target>0);
  visible(false);
  await flush();
  key('w'); // An input queued as the tab was hidden must not wake the score.
  await flush();
  assert.equal(ctx.state,'suspended');
  visible(true);
  await flush();
  assert.equal(ctx.state,'running');
  assert.equal(contexts.length,1);
  assert.equal(timers.length,1);
  assert.equal(tracks.length,2);
  assert.equal(tracks[0].when,tracks[1].when);
});

function slider(level,value){
  return {target:{type:'range',dataset:{level},value,nextElementSibling:{}}};
}

test('A mixer adjustment resumes the interrupted context and keeps the same score',async()=>{
  const {ctx,key,contexts,gains,timers,input}=await setup();
  key('Escape');
  ctx.state='interrupted';
  const change=slider('music','73');
  input(change);
  await flush();
  assert.equal(ctx.state,'running');
  assert.equal(gains[1].target,.73);
  assert.equal(change.target.nextElementSibling.textContent,'73%');
  assert.equal(contexts.length,1);
  assert.equal(timers.length,1);
});

test('Mixer adjustments while muted or hidden change levels without waking audio',async()=>{
  const {ctx,key,gains,input,visible,mute}=await setup();
  key('Escape');
  mute();
  ctx.state='interrupted';
  input(slider('ambience','0'));
  await flush();
  assert.equal(ctx.state,'interrupted');
  assert.equal(gains[0].target,0);
  assert.equal(gains[2].target,0);
  mute();
  await flush();
  assert.equal(ctx.state,'running');
  visible(false);
  await flush();
  input(slider('effects','100'));
  await flush();
  assert.equal(ctx.state,'suspended');
  assert.equal(gains[3].target,1);
});

test('Invalid mixer input cannot wake audio or change a channel',async()=>{
  const {ctx,key,gains,input}=await setup();
  key('Escape');
  ctx.state='interrupted';
  const before=gains[1].target;
  for(const event of [slider('other','12'),slider('music',''),slider('music','bad'),
    slider('music','-1'),slider('music','101')]){
    input(event);
    await flush();
    assert.equal(ctx.state,'interrupted');
    assert.equal(gains[1].target,before);
    assert.equal(event.target.nextElementSibling.textContent,undefined);
  }
});
