'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'Play.js'),'utf8');
const start=source.slice(source.indexOf('  function audioStart(){'),source.indexOf('  function play('));
assert(start.includes('function audioStart()'));
const result=vm.runInNewContext(`
  let sound,master,air,pan,grain,score,musicScheduled=false;
  const buses={},channels={music:1,ambience:1,effects:1};
  const opts={sound:true,levels:{music:72,ambience:65,effects:85}};
  const document={hidden:false};
  let attempts=0,closes=0,intervals=0,scores=0,resumes=0;
  class AudioContext{
    constructor(){attempts++;this.destination={}}
    createGain(){return {gain:{value:0},connect(){}}}
    close(){closes++;return Promise.resolve()}
  }
  const window={AudioContext,setInterval(){intervals++}};
  const MacarScore={create(){scores++;return {}}},console={warn(){}};
  function mix(){}
  function music(){}
  function resumeAudio(){resumes++}
  function ambience(){
    air={};grain={};
    if(attempts===1)throw Error('Device graph failure');
  }
  ${start}
  audioStart();
  const first={attempts,closes,intervals,scores,resumes,
    cleared:!sound&&!master&&!air&&!grain&&!score&&Object.keys(buses).length===0};
  audioStart();
  audioStart();
  const second={attempts,closes,intervals,scores,resumes,
    ready:!!sound&&!!score&&!!air&&Object.keys(buses).length===3};
  JSON.stringify({first,second});
`);
const {first,second}=JSON.parse(result);
assert.deepEqual(first,{attempts:1,closes:1,intervals:0,scores:0,resumes:0,cleared:true});
assert.deepEqual(second,{attempts:2,closes:1,intervals:1,scores:1,resumes:2,ready:true});
console.log('Audio graph startup failure releases the context and retries without duplicate score updates.');
