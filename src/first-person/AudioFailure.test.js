'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('A lost audio voice cannot interrupt awakening, ring selection or autosave',async()=>{
  let voices=0,device;
  const warnings=[];
  const node=()=>({connect(to){return to;}});
  class AudioContext{
    resume(){throw Error('route interrupted');}
    suspend(){throw Error('device disconnected');}
    constructor(){device=this;this.state='running';this.sampleRate=1000;this.currentTime=0;}
    createBuffer(){return {getChannelData:()=>new Float32Array(2000)};}
    createBufferSource(){return {...node(),start(){}};}
    createBiquadFilter(){return {...node(),frequency:{}};}
    createGain(){return {...node(),gain:{setTargetAtTime(){}}};}
    createOscillator(){voices++;throw Error('voice unavailable');}
    decodeAudioData(){return new Promise(()=>{});}
  }
  const data=new Map();
  const {listeners,elements,frame,game,document}=await boot({
    audio:{console:{warn:message=>warnings.push(message)},AudioContext,atob,setInterval(){},MACAR_TRACKS:{'deep-oath':'AA==','iron-host':'AA=='}},
    localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
  });
  const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  click('use');
  for(let i=0;i<40&&!elements.modal.open;i++)frame(70);
  assert(voices>0);
  assert.equal(elements.modal.className,'speech');
  device.state='interrupted';
  click('ring','kin');
  document.hidden=true;
  listeners.visibilitychange();
  document.hidden=false;
  listeners.visibilitychange();
  assert(voices>=3);
  assert.deepEqual(warnings,['Dungeon audio cue unavailable']);
  assert.equal(game.s.flags.ring,'kin');
  assert.equal(JSON.parse(data.get('legendofmacar.underworld.book1.v2')).flags.ring,'kin');
});