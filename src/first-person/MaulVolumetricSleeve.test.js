'use strict';
const assert=require('node:assert/strict');
const {pose,timing,forearm,upperArmMesh,draw}=require('./Maul');
let cases=0;
for(const quiet of [false,true])for(const rite of [false,true])
for(let i=0;i<=60;i++){
  const t=i/60;
  for(const state of [{remaining:timing.duration*t},{blocking:t},
    {remaining:timing.duration*t,blocking:.5},{digging:timing.dig*t},
    {casting:true,remaining:timing.cast*t}]){
    const rig=pose({...state,quiet,rite,time:t,walk:.8,sway:-.7});
    for(let j=0;j<2;j++){
      const left=j===0,{elbow}=forearm(rig.grips[j],left);
      const {centers,rings,faces}=upperArmMesh(elbow,left);
      assert.equal(rings.length,5);
      assert(rings.every(r=>r.length===12&&r.every(v=>v.every(Number.isFinite)&&v[2]>.5)));
      assert(Math.abs(centers[1][0]-elbow.x)<1e-8&&Math.abs(centers[1][1]-elbow.y)<1e-8);
      assert(Math.abs(centers[4][0]-(left?450:1240))<1e-8&&Math.abs(centers[4][1]-1080)<1e-8);
      assert(faces.length>12&&faces.length<50,'Cull hidden faces and bound draw cost');
      assert(faces.every((f,i)=>!i||f.depth<=faces[i-1].depth));
      assert(faces.every(f=>f.normal.every(Number.isFinite)&&f.points.flat().every(Number.isFinite)&&
        Math.abs(Math.hypot(...f.normal)-1)<1e-8));
      assert(new Set(faces.map(f=>f.color)).size>3,'Directional normals must produce volume shading');
      assert(rings.every(r=>Math.max(...r.map(v=>v[2]))-Math.min(...r.map(v=>v[2]))>.005),'Ring must have true camera depth');
      cases++;
    }
  }
}
let paths=0,depth=0;
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),
  save(){depth++;},restore(){depth--;},fill(){if(typeof ctx.fillStyle==='string'&&ctx.fillStyle.startsWith('rgb('))paths++;}
},{get(target,key){return key in target?target[key]:(()=>{});}});
const rig=pose({blocking:1});
draw({width:1280,height:960,getContext:()=>ctx},rig);
assert.equal(depth,0);
assert.equal(paths,rig.grips.reduce((n,h,i)=>n+upperArmMesh(forearm(h,i===0).elbow,i===0).faces.length,0));
console.log(cases+' camera-space volumetric sleeve cases and actual face draw passed');
