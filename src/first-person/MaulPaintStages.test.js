'use strict';
const assert=require('node:assert/strict');
const {draw,pose}=require('./Maul');
// An observer may read the cumulative canvas at each stage, never change
// the draw order. Compare the full drawing transcript, not a hidden layer.
function record(rig,observe,misbind=false){
  const calls=[],stages=[],gradientIds=new Map();
  let changedBinding=false;
  const ctx=new Proxy({},{
    get(target,key){
      if(key==='canvas')return canvas;
      if(key==='isContextLost')return ()=>false;
      if(key==='createLinearGradient'||key==='createRadialGradient')
        return (...args)=>{
          const id=gradientIds.size;
          const gradient={addColorStop(...a){calls.push(['stop',id,...a]);}};
          gradientIds.set(gradient,id);
          calls.push([key,id,...args]);
          return gradient;
        };
      return (...args)=>calls.push([String(key),...args]);
    },
    set(target,key,value){
      if(gradientIds.has(value)){
        let id=gradientIds.get(value);
        // Negative control: substitute a different existing gradient once.
        if(misbind&&!changedBinding&&gradientIds.size>1){
          id=(id+1)%gradientIds.size;
          changedBinding=true;
        }
        value=['gradient',id];
      }
      calls.push(['set',String(key),value]);return true;
    }
  });
  const canvas={width:1280,height:960,getContext:()=>ctx};
  const result=draw(canvas,rig,observe?(stage,surface)=>{
    assert.equal(surface,canvas);
    stages.push([stage,calls.length]);
  }:undefined);
  assert.equal(result,true);
  if(misbind)assert.equal(changedBinding,true);
  return {calls,stages};
}
for(const quiet of [false,true])for(const state of [{},{blocking:1},{remaining:.37},{remaining:.12}]){
  const rig=pose({...state,quiet});
  const baseline=record(rig,false),candidate=record(rig,true);
  assert.deepEqual(candidate.calls,baseline.calls);
  assert.notDeepEqual(record(rig,true,true).calls,baseline.calls);
  assert.deepEqual(candidate.stages.map(s=>s[0]),['arms','weapon','fists']);
  assert(candidate.stages.every((s,i)=>s[1]>0&&(!i||s[1]>candidate.stages[i-1][1])));
}
console.log('Cumulative maul paint observation preserves the complete draw transcript');
