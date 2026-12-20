'use strict';
const assert=require('node:assert/strict');
const {pose,timing,forearm,upperArmMesh,limbOutline,draw}=require('./Maul');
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
      assert(faces.every(f=>f.normal.every(Number.isFinite)&&f.points.flat().every(Number.isFinite)&&
        Math.abs(Math.hypot(...f.normal)-1)<1e-8));
      const projected=faces.flatMap(f=>f.points);
      const uniqueCoordinates=new Set(projected.map(p=>p.join(',')));
      assert.equal(new Set(projected).size,uniqueCoordinates.size,
        'Shared mesh vertices must reuse the same projected point');
      const areas=faces.map(({points})=>points.reduce((sum,[x,y],i)=>{
        const [nx,ny]=points[(i+1)%points.length];
        return sum+x*ny-y*nx;
      },0)).filter(a=>Math.abs(a)>1e-7);
      assert(areas.length>12&&areas.every(a=>Math.sign(a)===Math.sign(areas[0])),
        'Front faces have consistent winding for a compound fill');
      assert(rings.every(r=>Math.max(...r.map(v=>v[2]))-Math.min(...r.map(v=>v[2]))>.005),'Ring must have true camera depth');
      cases++;
    }
  }
}
let sleeves=0,subpaths=0,depth=0,moves=0;
const ctx=new Proxy({createLinearGradient:()=>({colors:[],addColorStop(_,c){this.colors.push(c);}}),
  beginPath(){moves=0;},moveTo(){moves++;},
  save(){depth++;},restore(){depth--;},
  fill(){if(ctx.fillStyle?.colors?.[0]==='#251719'){sleeves++;subpaths+=moves;}}
},{get(target,key){return key in target?target[key]:(()=>{});}});
const rig=pose({blocking:1});
draw({width:1280,height:960,getContext:()=>ctx},rig);
assert.equal(depth,0);
assert.equal(sleeves,2,'Each projected sleeve is filled once');
assert.equal(subpaths,rig.grips.reduce((n,h,i)=>n+limbOutline(upperArmMesh(forearm(h,i===0).elbow,i===0).faces).length,0));
console.log(cases+' camera-space sleeve cases; each sleeve uses one seam-free compound fill');
