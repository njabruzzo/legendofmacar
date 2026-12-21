'use strict';
const assert=require('node:assert/strict');
const {pose,timing,forearm,sleeveGeometry}=require('./Maul');
let cases=0;
for(const quiet of [false,true])for(const rite of [false,true])
for(let i=0;i<=100;i++){
  const t=i/100;
  for(const state of [{remaining:timing.duration*t},{blocking:t},
    {digging:timing.dig*t},{casting:true,remaining:timing.cast*t}]){
    const rig=pose({...state,quiet,rite,time:t,walk:.8,sway:-.7});
    for(let index=0;index<2;index++){
      const left=index===0,{elbow}=forearm(rig.grips[index],left);
      const {near,far,shoulderNear,shoulderFar}=sleeveGeometry(elbow,left);
      const shoulderX=left?450:1240,dx=shoulderX-elbow.x,dy=1080-elbow.y;
      for(const [a,b,width,cx,cy] of [[near,far,120,elbow.x,elbow.y],
        [shoulderNear,shoulderFar,170,shoulderX,1080]]){
        assert(a.concat(b).every(Number.isFinite));
        assert(Math.abs(Math.hypot(b[0]-a[0],b[1]-a[1])-width)<1e-8);
        assert(Math.abs((b[0]-a[0])*dx+(b[1]-a[1])*dy)<1e-8);
        assert(Math.abs((a[0]+b[0])/2-cx)<1e-8);
        assert(Math.abs((a[1]+b[1])/2-cy)<1e-8);
      }
      cases++;
    }
  }
}
console.log(cases+' fixed-shoulder tangent sleeve geometry cases passed');
