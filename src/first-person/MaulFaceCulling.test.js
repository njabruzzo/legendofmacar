'use strict';
const assert=require('node:assert/strict');
const {pose,forearm,upperArmMesh,forearmMesh,sleeveGeometry}=require('./Maul');
// Culling must be identical in diagnostic and paint-only modes.
let faces=0;
for(const quiet of [false,true])for(const rite of [0,.5,1])
for(const blocking of [0,.25,.5,.75,1])for(let k=0;k<=20;k++){
  const rig=pose({quiet,rite,blocking,remaining:k*.57/20,walk:-.7,sway:.9});
  rig.grips.forEach((hand,i)=>{
    const left=i===0,{elbow}=forearm(hand,left);
    for(const build of [normals=>upperArmMesh(elbow,left,normals),
      normals=>forearmMesh(hand,elbow,normals)]){
      const diagnostic=build(true),paint=build(false);
      assert.deepEqual(paint.rings,diagnostic.rings);
      assert.deepEqual(paint.centers,diagnostic.centers);
      assert.deepEqual(paint.faces,diagnostic.faces.map(({points})=>({points})));
      for(const {normal} of diagnostic.faces){
        assert(Math.abs(Math.hypot(...normal)-1)<1e-12);
        faces++;
      }
    }
  });
}
assert(faces>0);

// Independent reference culling from camera-space rings. Keep generic
// centroid arithmetic here so the quad fast path cannot certify itself.
function referenceFaces(rings){
  const faces=[];
  function face(vertices){
    const [o,a,b]=vertices;
    const u=a.map((x,i)=>x-o[i]),v=b.map((x,i)=>x-o[i]);
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const center=[0,0,0];
    for(const p of vertices)for(let i=0;i<3;i++)center[i]+=p[i]/vertices.length;
    if(n[0]*center[0]+n[1]*center[1]+n[2]*center[2]>=0)return;
    faces.push({points:vertices.map(([x,y,z])=>[640+900*x/z,480+900*y/z])});
  }
  for(let k=0;k<rings.length-1;k++)for(let j=0;j<rings[k].length;j++){
    const n=(j+1)%rings[k].length;
    face([rings[k][j],rings[k][n],rings[k+1][n],rings[k+1][j]]);
  }
  face(rings[0].slice().reverse());face(rings.at(-1));
  return faces;
}
for(const quiet of [false,true])for(const blocking of [0,.2,.5,.8,1])
for(const sway of [-1,0,1])for(let k=0;k<=30;k++){
  const rig=pose({quiet,blocking,sway,remaining:k*.57/30,walk:.9});
  for(let i=0;i<2;i++){
    const hand=rig.grips[i],left=i===0,{elbow}=forearm(hand,left);
    for(const mesh of [upperArmMesh(elbow,left,false),forearmMesh(hand,elbow,false)])
      assert.deepEqual(mesh.faces,referenceFaces(mesh.rings));
  }
}

// A depth-aligned upper arm has a valid 3D sleeve even when its elbow
// and shoulder coincide in screen space. Never pass NaN into Canvas.
for(const left of [false,true]){
  const x=left?450:1240,y=1080,elbow={x,y,z:1.35};
  const sleeve=sleeveGeometry(elbow,left);
  assert.deepEqual(sleeve,{near:[x-60,y],far:[x+60,y],
    shoulderNear:[x-85,y],shoulderFar:[x+85,y]});
  const mesh=upperArmMesh(elbow,left);
  assert(mesh.rings.flat(2).every(Number.isFinite));
  assert(mesh.faces.length>0);
}
