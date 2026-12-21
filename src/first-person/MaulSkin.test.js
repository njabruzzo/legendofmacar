'use strict';
const assert=require('node:assert/strict');
const {pose,timing,draw}=require('./Maul');
let curves=0;
for(const quiet of [false,true])for(let i=0;i<=60;i++){
  const t=i/60;
  for(const state of [{remaining:timing.duration*t},{blocking:t},{digging:timing.dig*t}]){
    let count=0,depth=0;
    const context=new Proxy({
      createLinearGradient:()=>({addColorStop(){}}),
      save(){depth++;},restore(){depth--;},
      quadraticCurveTo(...coords){
        assert(coords.every(Number.isFinite));
        count++;
      }
    },{get(target,key){return key in target?target[key]:(()=>{});}});
    draw({width:1280,height:960,getContext:()=>context},
      pose({...state,quiet,time:t,walk:.8,sway:-.4}));
    assert.equal(depth,0,'Unbalanced canvas state');
    assert.equal(count,114,'Both wrist heels, palms, thumbs and eight finger pads must be rounded');
    curves+=count;
  }
}
console.log(curves+' finite rounded skin segments across swing, guard and dig');
