'use strict';
const assert=require('node:assert/strict');
const {pose,draw,timing}=require('./Maul');
function record(rig,width){
  let depth=0,pathHasCurve=false,pathHasLine=false;
  const stack=[],folds=[];
  const ctx=new Proxy({
    save(){stack.push(depth);},
    restore(){depth=stack.pop();},
    beginPath(){pathHasCurve=false;pathHasLine=false;},
    lineTo(){pathHasLine=true;},
    bezierCurveTo(){pathHasCurve=true;},
    clip(){assert.ok(pathHasLine&&!pathHasCurve,'Clip must use mesh path');depth++;},
    fill(){
      if(this.fillStyle==='#ec995a23'||this.fillStyle==='#1c101645')
        folds.push({depth,curve:pathHasCurve});
      else if(this.fillStyle==='#8ee4da')assert.equal(depth,0,'Bracer rune must not inherit sleeve clip');
    },
    createLinearGradient(){return {addColorStop(){}};}
  },{get:(target,key)=>key in target?target[key]:(()=>{})});
  draw({width,height:width*.75,getContext:()=>ctx},rig);
  assert.equal(stack.length,0,'Unbalanced canvas save/restore');
  assert.equal(depth,0,'Clip escaped render');
  return folds;
}
let count=0;
for(const width of [560,1280])for(const rite of [0,.5,1])for(const quiet of [false,true])for(let i=0;i<=40;i++){
  for(const state of [{remaining:timing.duration*i/40},{blocking:i/40},{digging:timing.dig*i/40},{casting:true,remaining:timing.cast*i/40}]){
    const folds=record(pose({...state,rite,quiet}),width);
    assert.equal(folds.length,4);
    for(const fold of folds){assert.equal(fold.depth,1,'Cloth fold escaped projected mesh clip');assert.ok(fold.curve);}
    count++;
  }
}
console.log(count+' scoped cloth clip cases passed');
