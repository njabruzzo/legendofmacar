'use strict';
const assert=require('node:assert/strict');
const {pose,timing,forearm,upperArmMesh}=require('./Maul');
const unproject=(p,z)=>[(p.x-640)*z/900,(p.y-480)*z/900,z];
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
let cases=0;
for(const quiet of [false,true])for(const rite of [0,1])
for(const blocking of [0,.5,1])for(let i=0;i<=100;i++){
  const t=i/100;
  for(const input of [{remaining:timing.duration*t},{digging:timing.dig*t},
    {casting:true,remaining:timing.cast*t}]){
    const rig=pose({...input,quiet,rite,blocking,time:t,walk:.8,sway:-.7});
    for(let j=0;j<2;j++){
      const left=j===0,hand=rig.grips[j],{elbow,length,angle}=forearm(hand,left);
      assert(Number.isFinite(elbow.z),'Authored pose must solve without fallback');
      const shoulder=unproject({x:left?450:1240,y:1080},1);
      const wrist=unproject(hand,1.3),joint=unproject(elbow,elbow.z);
      assert(Math.abs(distance(shoulder,joint)-.62)<1e-8,'Fixed upper bone length');
      assert(Math.abs(distance(wrist,joint)-.58)<1e-8,'Fixed lower bone length');
      assert(Math.abs(length-Math.hypot(elbow.x-hand.x,elbow.y-hand.y))<1e-8);
      assert(Math.abs(angle-Math.atan2(hand.x-elbow.x,elbow.y-hand.y))<1e-8);
      const sx=(left?450:1240)-hand.x,sy=1080-hand.y;
      const dx=elbow.x-hand.x,dy=elbow.y-hand.y;
      const bend=(left?-1:1)*(dx*sy-dy*sx)/(sx*sx+sy*sy);
      assert(bend>=0&&bend<.35,'Keep elbow outward without excessive flare');
      assert(elbow.x>=0&&elbow.x<=1280,'Avoid lateral elbow clipping in authored poses');
      const mesh=upperArmMesh(elbow,left);
      const center=mesh.rings[1].reduce((sum,v)=>sum.map((x,k)=>x+v[k]/12),[0,0,0]);
      assert(distance(center,joint)<1e-8,'Sleeve starts at solved elbow in actual depth');
      cases++;
    }
  }
}
for(const left of [false,true]){
  const p=forearm({x:4000,y:4000},left);
  assert([p.elbow.x,p.elbow.y,p.length,p.angle].every(Number.isFinite));
}
console.log(cases+' fixed-length camera-space elbow cases passed');
