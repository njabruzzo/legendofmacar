'use strict';
const assert=require('node:assert/strict');
const {pose,forearm,upperArmMesh,forearmMesh,timing}=require('./Maul');

// Adjacent cross sections must share an orientation even when their
// centers, sizes and camera depths change throughout the animation.
const upper=[[-.13,36],[0,60],[.22,69],[.56,88],[1,85]];
const lower=[[.53,49],[.72,58],[.94,66],[1.08,49]];
let rings=0;
for(const rite of [0,.5,1])for(const quiet of [false,true])
for(const sway of [-1,0,1])for(let i=0;i<=30;i++){
  const t=i/30;
  for(const state of [{blocking:t},{remaining:timing.duration*t},
    {digging:timing.dig*t},{casting:true,remaining:timing.cast*t}]){
    const rig=pose({...state,rite,quiet,sway,walk:sway,time:t});
    for(let j=0;j<2;j++){
      const hand=rig.grips[j],left=j===0,{elbow}=forearm(hand,left);
      for(const [mesh,profile,farDepth] of [
        [upperArmMesh(elbow,left),upper,1],
        [forearmMesh(hand,elbow),lower,1.3]]){
        const directions=mesh.rings.map((ring,k)=>{
          const [position,width]=profile[k];
          const radius=width*(1.3+(farDepth-1.3)*position)/900;
          const center=ring.reduce((a,v)=>a.map((x,d)=>x+v[d]/ring.length),[0,0,0]);
          return ring.map(v=>v.map((x,d)=>(x-center[d])/radius));
        });
        for(const ring of directions){
          ring.forEach((v,k)=>v.forEach((x,d)=>{
            assert(Math.abs(x-directions[0][k][d])<1e-10,'Ring orientation drift');
          }));
          rings++;
        }
      }
    }
  }
}
console.log(rings+' aligned cross sections');
