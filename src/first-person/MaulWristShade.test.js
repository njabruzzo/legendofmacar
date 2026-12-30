'use strict';
const assert=require('node:assert/strict');
const {pose,timing,gripAnatomy,draw,swingArms,swingProjection}=require('./Maul');
let count=0;
for(const rite of [0,1])for(const quiet of [false,true])for(let i=0;i<=40;i++){
  const t=i/40;
  for(const state of [{remaining:timing.duration*t},{blocking:t},
    {digging:timing.dig*t},{casting:true,remaining:timing.cast*t}]){
    const rig=pose({...state,rite,quiet,time:t,walk:.8,sway:-.7});
    const gradients=[];
    const ctx=new Proxy({
      createLinearGradient(...ends){
        const colors=[];
        return {addColorStop(_,color){
          colors.push(color);
          if(colors.join(',')==='#cc915d,#935636,#4b2a22')gradients.push(ends);
        }};
      }
    },{get:(o,k)=>k in o?o[k]:()=>{}});
    assert.equal(draw({width:1280,height:960,getContext:()=>ctx},rig),true);
    const expected=[];
    for(let j=0;j<2;j++){
      const {heel}=gripAnatomy(rig,j,swingArms(rig,swingProjection(rig))[j].local);
      expected.push([...heel[1],...heel[2]],[-36,-30,28,32]);
    }
    assert.deepEqual(gradients,expected,'Heel shading follows wrist; pads keep fixed shading');
    assert(gradients.flat().every(Number.isFinite));
    count+=2;
  }
}
assert.equal(count,1312);
console.log(count+' moving wrist gradient pairs and unchanged pad gradients');
