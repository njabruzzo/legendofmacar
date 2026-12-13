'use strict';
const assert=require('node:assert/strict');
const {create,theme}=require('./Score');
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
const score=create(ctx,node());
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
