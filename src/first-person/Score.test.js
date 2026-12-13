'use strict';
const assert=require('node:assert/strict');
const {synth,theme}=require('./Score');
const state={s:{},room:{},p:{x:0,y:0},world:{clear:()=>true},mobs:[]};
assert.equal(theme(state),'halls');
const foe={x:2,y:2,hp:13,mode:'chase'};
state.mobs=[foe];assert.equal(theme(state),'danger');
state.world.clear=()=>false;assert.equal(theme(state),'halls');
state.s.combat={};assert.equal(theme(state),'battle');
foe.boss=true;assert.equal(theme(state),'boss');
state.s.dead=true;assert.equal(theme(state),'lost');
state.s={won:true};assert.equal(theme(state),'rest');
const starts=[],stops=[],levels=[];
function node(){
  const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},
    setTargetAtTime(value,t){levels.push([value,t]);}};
  return {connect(dest){return dest;},gain:param,detune:{},frequency:param,delayTime:{},
    setPeriodicWave(){},start(t){starts.push(t);},stop(t){stops.push(t);}};
}
const ctx={currentTime:0,createGain:node,createOscillator:node,createDelay:node,createBiquadFilter:node,createPeriodicWave:()=>({})};
const score=synth(ctx,node());
score.update('halls');
const n=starts.length;assert(n>=4);
score.update('halls');assert.equal(starts.length,n,'No duplicate scheduling');
for(let i=1;i<=780;i++){
  ctx.currentTime=i/10;
  score.update(i<320?'halls':i<470?'battle':i<640?'boss':'rest');
}
assert(starts.at(-1)>77.5);
assert(starts.every((t,i)=>Number.isFinite(t)&&t<stops[i]));
assert.equal(levels.length,12,'Only change levels when the scene changes');
ctx.currentTime=500;
const before=starts.length;score.update('halls');
assert(starts.length-before<12,'Do not replay missed beats after resuming');
console.log('Music cues, two full phrases, transitions and audio resume passed.');

// Verify that decoded arrangements start together and changes of scene only
// adjust their gain. Neither the exploration loop nor the battle loop restarts.
async function scoreMix(){
  const fs=require('node:fs'),path=require('node:path');
  const tracks=['deep-oath','iron-host'];
  globalThis.MACAR_TRACKS=Object.fromEntries(tracks.map(k=>[k,fs.readFileSync(
    path.resolve(__dirname,'../../assets/first-person',k+'.mp3')).toString('base64')]));
  const sources=[],fades=[];
  const audio={currentTime:7,async decodeAudioData(bytes){
    assert(bytes.byteLength>800000);
    assert.equal(Buffer.from(bytes).toString('ascii',0,3),'ID3');
    const data=new Float32Array(1000);
    data[0]=.19;data[data.length-1]=-.06;
    return {duration:64,length:data.length,numberOfChannels:1,sampleRate:32000,getChannelData:()=>data};
  },createBufferSource(){
    const s={connect(bus){return bus;},start(at){this.at=at;}};
    sources.push(s);return s;
  },createGain(){return {gain:{setTargetAtTime(v){fades.push(v);}},connect(){}};}};
  const player=require('./Score').create(audio,{});
  player.update('danger');
  assert(await player.ready);
  assert.equal(sources.length,2);
  assert.equal(sources[0].at,sources[1].at);
  assert(sources.every(s=>s.loop&&s.loopEnd===64));
  for(const source of sources){
    const v=source.buffer.getChannelData(0);
    assert(Math.abs(v[0]-v.at(-1))<1e-6);
    assert.equal(v[500],0);
  }
  assert(fades[0]>fades[1]&&fades[1]>0);
  player.update('battle');
  assert.equal(fades[2],0);assert(fades[3]>fades[1]);
  player.update('halls');assert.equal(fades[5],0);
  assert.equal(sources.length,2);
  console.log('Orchestra assets, shared downbeat and combat crossfade passed');
}
scoreMix().catch(e=>{console.error(e);process.exitCode=1;});
