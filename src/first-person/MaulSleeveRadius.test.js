'use strict';
const assert=require('node:assert/strict');
const {pose,timing,forearm,upperArmMesh}=require('./Maul');
// Cross sections retain physical radii and foreshorten naturally.
const profile=[[-.13,36],[0,60],[.22,69],[.56,88],[1,85]];
let checks=0;
for(const quiet of [false,true])for(const rite of [0,1])
for(const blocking of [0,.5,1])for(let i=0;i<=50;i++){
  const t=i/50;
  for(const state of [{remaining:timing.duration*t},{digging:timing.dig*t},
    {casting:true,remaining:timing.cast*t}]){
    const rig=pose({...state,quiet,rite,blocking,time:t,walk:.8,sway:-.7});
    for(let j=0;j<2;j++){
      const {elbow}=forearm(rig.grips[j],j===0);
      const mesh=upperArmMesh(elbow,j===0);
      mesh.rings.forEach((ring,k)=>{
        const center=ring.reduce((a,v)=>a.map((x,d)=>x+v[d]/ring.length),[0,0,0]);
        const [position,width]=profile[k];
        const distance=v=>Math.hypot(...v.map((x,d)=>x-center[d]));
        const radius=width*(1.3-.3*position)/900;
        assert(Math.abs(distance(ring[0])-radius)<1e-8,'Physical radius is independent of pose depth');
        assert(Math.abs(distance(ring[3])-.72*radius)<1e-8,'Preserve elliptical cross section');
        assert(ring.every(v=>v.every(Number.isFinite)&&v[2]>.5),'Valid near-plane clearance');
        checks+=3;
      });
    }
  }
}
console.log(checks+' fixed-radius sleeve assertions passed');
