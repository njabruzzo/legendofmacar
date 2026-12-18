'use strict';
const assert=require('node:assert/strict');
const Maul=require('./Maul.js');
// All 20 disjoint shaft grain segments retain their coordinates in one stroke.
const expected=Array.from({length:20},(_,i)=>[
  ['M',-11,-22-i*14],['L',11,-30-i*14]
]).flat();
let count=0;
for(const quiet of [false,true])for(const blocking of [0,.5,1]){
  for(let i=0;i<=60;i++){
    let path=[],grain=[];
    const ctx=new Proxy({
      beginPath(){path=[];},
      moveTo(x,y){path.push(['M',x,y]);},
      lineTo(x,y){path.push(['L',x,y]);},
      stroke(){if(this.strokeStyle==='#39261b')grain.push(path.slice());},
      createLinearGradient(){return {addColorStop(){}};}
    },{get(target,key){return key in target?target[key]:()=>{};}});
    const rig=Maul.pose({quiet,blocking,remaining:i*.57/60,time:i/60});
    Maul.draw({width:1280,height:960,getContext:()=>ctx},rig);
    assert.equal(grain.length,1,'shaft grain must be one disjoint path');
    assert.deepEqual(grain[0],expected);
    count++;
  }
}
console.log('Maul shaft batch: '+count+' poses passed');
