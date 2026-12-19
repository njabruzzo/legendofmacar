'use strict';
const assert=require('node:assert/strict');
const {pose,timing,forearm,forearmMesh}=require('./Maul');
const profile=[[.53,49],[.72,58],[.94,66],[1.08,49]];
let checks=0;
for(const quiet of [false,true])for(const rite of [0,1])
for(const blocking of [0,.5,1])for(let i=0;i<=50;i++){
  const t=i/50;
  for(const state of [{remaining:timing.duration*t},{digging:timing.dig*t},
    {casting:true,remaining:timing.cast*t}]){
    const rig=pose({...state,quiet,rite,blocking,time:t,walk:.8,sway:-.7});
    for(let j=0;j<2;j++){
      const hand=rig.grips[j],{elbow}=forearm(hand,j===0);
      const mesh=forearmMesh(hand,elbow),z=elbow.z??1.35;
      const start=[(hand.x-640)*1.3/900,(hand.y-480)*1.3/900,1.3];
      const end=[(elbow.x-640)*z/900,(elbow.y-480)*z/900,z];
      assert(mesh.faces.length>0&&mesh.rings.length===profile.length);
      checks++;
      mesh.rings.forEach((ring,k)=>{
        const [position,width]=profile[k];
        const center=ring.reduce((p,v)=>p.map((x,d)=>x+v[d]/ring.length),[0,0,0]);
        const expected=start.map((x,d)=>x+(end[d]-x)*position);
        assert(Math.hypot(...center.map((x,d)=>x-expected[d]))<1e-8,'Skeletal anchors');
        assert(Math.abs(Math.hypot(...ring[0].map((x,d)=>x-center[d]))-width*1.3/900)<1e-8,'Fixed radius');
        assert(ring.every(v=>v.every(Number.isFinite)&&v[2]>.5),'Near-plane clearance');
        checks+=3;
      });
    }
  }
}
console.log(checks+' volumetric forearm assertions passed');
