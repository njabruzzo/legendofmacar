'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
function verify(assert,source){
  const start=source.indexOf('  function audioStart(){');
  const end=source.indexOf('\n  function play(',start);
  assert(start>=0&&end>start);
  const startup=source.slice(start,end);
  const state=source.match(/  let air,pan,grain,drip=4,score,nextCall=0[^;]*;/)[0];
  const cues=source.slice(source.indexOf('  function noise('),source.indexOf('  async function setAudioActive('))+
    source.slice(end,source.indexOf('  function chime('));
  let checks=0;
  const check=(ok,message)=>{checks++;assert(ok,message);};
  function scenario(){
    const contexts=[],scores=[],timers=[],warnings=[];
    const document={hidden:false},opts={sound:true,levels:{music:72,ambience:65,effects:85}};
    let fail=false,resumes=0;
    const voices=[];
    function AudioContext(){
      this.state='running';this.destination={};contexts.push(this);
      this.currentTime=0;
      const node=()=>({connect(to){return to;},start(){},stop(){}});
      this.createGain=()=>({...node(),gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}});
      this.createBiquadFilter=()=>({...node(),frequency:{}});
      this.createBufferSource=()=>{voices.push('noise');return node();};
      this.createOscillator=()=>{voices.push('tone');return {...node(),frequency:{}};};
      this.close=()=>{this.state='closed';return Promise.resolve();};
    }
    const window={AudioContext,setInterval(fn,ms){timers.push({fn,ms});return timers.length;}};
    const MacarScore={create(ctx){if(fail)throw Error('device');const result={ctx,updates:0};scores.push(result);return result;}};
    const make=new Function('window','document','opts','AudioContext','MacarScore','resumeAudio','mix','ambience','console',
      'let sound,master;const buses={},channels={music:1,ambience:1,effects:1};'+state+
      '\nfunction music(){if(score)score.updates++;}\n'+startup+cues+
      'const g={area:{},s:{n:2},time:5};function releaseCue(){}function droppedCue(error){throw error;}'+
      'function idle(){grain={};air={gain:{setTargetAtTime(){}}};soundscape();noise(.1,500,.2);play([210]);}'+
      '\nreturn {audioStart,idle,get sound(){return sound;},get score(){return score;},get buses(){return buses;}};');
    const api=make(window,document,opts,AudioContext,MacarScore,()=>resumes++,()=>{},()=>{}, {warn(...args){warnings.push(args);}});
    api.audioStart();
    check(contexts.length===1&&scores.length===1,'initial context');
    check(timers.length===1&&timers[0].ms===100,'initial music timer');
    api.audioStart();
    check(contexts.length===1&&resumes===2,'running context reused');
    api.sound.state='suspended';api.audioStart();
    check(contexts.length===1&&resumes===3,'suspended context resumed');
    api.sound.state='closed';
    api.idle();
    assert.deepEqual(voices,[],'A due drip, noise and a tone must not allocate on a closed device');
    document.hidden=true;api.audioStart();
    check(contexts.length===1,'hidden context is not rebuilt');
    document.hidden=false;opts.sound=false;api.audioStart();
    check(contexts.length===1,'muted context is not rebuilt');
    opts.sound=true;api.audioStart();
    check(contexts.length===2&&api.sound===contexts[1],'closed context replaced');
    check(api.score.ctx===contexts[1],'score bound to replacement');
    api.idle();
    assert.deepEqual(voices,['noise','noise','tone'],'The pending drip and both effects use the replacement');
    check(timers.length===1,'no duplicate music timer');
    timers[0].fn();
    check(scores[0].updates===1&&scores[1].updates===2,'timer updates only replacement score');
    api.sound.state='closed';fail=true;api.audioStart();
    check(contexts.length===3&&contexts[2].state==='closed','failed graph closed');
    check(api.sound===null&&api.score===null,'failed graph discarded');
    check(Object.keys(api.buses).length===0&&warnings.length===1,'failed graph buses cleared');
    timers[0].fn();
    fail=false;api.audioStart();
    check(contexts.length===4&&api.score.ctx===contexts[3],'next input retries');
    check(timers.length===1,'retry keeps one timer');
    timers[0].fn();
    check(scores[2].updates===2,'timer follows successful retry');
  }
  scenario();
  return checks;
}
verify(assert,fs.readFileSync(path.join(__dirname,'Play.js'),'utf8'));
console.log('Closed audio context recovery passed');
