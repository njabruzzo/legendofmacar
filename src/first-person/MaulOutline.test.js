'use strict';
const assert=require('node:assert/strict');
const {pose,timing,forearm,upperArmMesh,forearmMesh,limbOutline}=require('./Maul');
// Compare directed boundary edges after exact cancellation using vertex
// identity, not approximate projected coordinates.
function boundary(polygons,ids){
  const counts=new Map();
  for(const points of polygons)for(let i=0;i<points.length;i++){
    const a=ids.get(points[i]),b=ids.get(points[(i+1)%points.length]);
    assert(a!==undefined&&b!==undefined,'Outline must reuse mesh vertices');
    const key=a<b?a+':'+b:b+':'+a;
    counts.set(key,(counts.get(key)||0)+(a<b?1:-1));
  }
  return [...counts].filter(([,n])=>n!==0).sort((a,b)=>a[0].localeCompare(b[0]));
}
let meshes=0,previousEdges=0,outlineEdges=0;
for(const quiet of [false,true])for(const rite of [0,.5,1])for(let i=0;i<=24;i++){
  const t=i/24;
  for(const state of [{remaining:timing.duration*t},{blocking:t},
    {remaining:timing.duration*t,blocking:.5},{digging:timing.dig*t},
    {casting:true,remaining:timing.cast*t}]){
    const rig=pose({...state,quiet,rite,time:t,walk:.8,sway:-.7});
    for(let j=0;j<2;j++){
      const hand=rig.grips[j],left=j===0,{elbow}=forearm(hand,left);
      for(const mesh of [upperArmMesh(elbow,left,false),forearmMesh(hand,elbow,false)]){
        const faces=mesh.faces.map(f=>f.points),ids=new Map();
        for(const p of faces.flat())if(!ids.has(p))ids.set(p,ids.size);
        const outline=limbOutline(mesh.faces);
        assert.deepEqual(boundary(outline,ids),boundary(faces,ids));
        previousEdges+=faces.reduce((n,p)=>n+p.length,0);
        outlineEdges+=outline.reduce((n,p)=>n+p.length,0);
        meshes++;
      }
    }
  }
}
assert(outlineEdges<previousEdges*.5,'Remove most internal Canvas path segments');
const a=[0,0],b=[1,0],c=[0,1],d=[-1,0],e=[0,-1];
const touching=[{points:[a,b,c]},{points:[a,d,e]}];
assert.deepEqual(limbOutline(touching),touching.map(f=>f.points),'Ambiguous vertex falls back');
console.log(meshes+' sleeve meshes, '+previousEdges+' original segments, '+outlineEdges+' outline segments');


// Two disconnected loops retain their original projected point identity.
const separate=[{points:[a,b,c]},{points:[[4,0],[5,0],[4,1]]}];
const separated=limbOutline(separate);
assert.equal(separated.length,2);
for(let j=0;j<2;j++)for(let k=0;k<3;k++)assert.equal(separated[j][k],separate[j].points[k]);
// Duplicate directed edges must retain the original nonzero winding fallback.
const repeated=[{points:[a,b,c]},{points:[a,b,c]}];
assert.deepEqual(limbOutline(repeated),repeated.map(f=>f.points));
// Opposing edges between adjacent triangles cancel, not their outer contour.
const square=[1,1],joined=[{points:[a,b,c]},{points:[b,square,c]}];
assert.deepEqual(limbOutline(joined),[[a,b,square,c]]);
