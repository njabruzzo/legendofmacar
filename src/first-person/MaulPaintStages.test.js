'use strict';
const assert=require('node:assert/strict');
const {draw,pose}=require('./Maul');
// An observer may read the cumulative canvas at each stage, never change
// the draw order. Compare the full drawing transcript, not a hidden layer.
function record(rig,observe){
  const calls=[],stages=[];
  const ctx=new Proxy({},{
    get(target,key){
      if(key==='canvas')return canvas;
      if(key==='isContextLost')return ()=>false;
      if(key==='createLinearGradient'||key==='createRadialGradient')
        return (...args)=>{calls.push([key,...args]);return {addColorStop(...a){calls.push(['stop',...a]);}};};
      return (...args)=>calls.push([String(key),...args]);
    },
    set(target,key,value){calls.push(['set',String(key),value]);return true;}
  });
  const canvas={width:1280,height:960,getContext:()=>ctx};
  const result=draw(canvas,rig,observe?(stage,surface)=>{
    assert.equal(surface,canvas);
    stages.push([stage,calls.length]);
  }:undefined);
  assert.equal(result,true);
  return {calls,stages};
}
for(const quiet of [false,true])for(const state of [{},{blocking:1},{remaining:.37},{remaining:.12}]){
  const rig=pose({...state,quiet});
  const baseline=record(rig,false),candidate=record(rig,true);
  assert.deepEqual(candidate.calls,baseline.calls);
  assert.deepEqual(candidate.stages.map(s=>s[0]),['arms','weapon','fists']);
  assert(candidate.stages.every((s,i)=>s[1]>0&&(!i||s[1]>candidate.stages[i-1][1])));
}
console.log('Cumulative maul paint observation preserves the complete draw transcript');
