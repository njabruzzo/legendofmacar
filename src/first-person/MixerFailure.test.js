'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

test('A failed gain ramp cannot prevent mute or lose volume settings',async()=>{
  const data=new Map(),gains=[],warnings=[];
  let failed=false;
  const node=()=>({connect(to){return to;}});
  class AudioContext{
    constructor(){this.currentTime=1;this.sampleRate=1000;this.state='running';}
    createBuffer(){return {getChannelData:()=>new Float32Array(2000)};}
    createBufferSource(){return {...node(),start(){}};}
    createBiquadFilter(){return {...node(),frequency:{}};}
    decodeAudioData(){return new Promise(()=>{});}
    createGain(){
      const gain={setTargetAtTime(value){
        if(failed)throw Error('Ramp unavailable');
        this.value=value;
      },cancelScheduledValues(at){this.cancelled=at;}};
      gains.push(gain);
      return {...node(),gain};
    }
  }
  const h=await boot({
    audio:{AudioContext,atob,setInterval(){},console:{warn:m=>warnings.push(m)},MACAR_TRACKS:{'deep-oath':'AA==','iron-host':'AA=='}},
    localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
  });
  const key=key=>h.listeners.keydown({key,preventDefault(){}});
  const options=()=>JSON.parse(data.get('legendofmacar.underworld.book1.v2.options'));
  key('w');
  failed=true;
  key('v');
  assert.equal(gains[0].cancelled,1);
  assert.equal(gains[0].value,0);
  assert.equal(options().sound,false);
  h.elements.modal.events.input({target:{dataset:{level:'effects'},value:'27',nextElementSibling:{}}});
  assert.equal(options().levels.effects,27);
  assert.equal(gains[3].value,.27);
  assert.equal(warnings.length,1);
  failed=false;
  key('v');
  assert.equal(options().sound,true);
  assert(gains[0].value>0);
});
