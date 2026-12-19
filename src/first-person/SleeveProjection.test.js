'use strict';
const assert=require('node:assert/strict');
const {pose,forearm,upperArmMesh,forearmMesh}=require('./Maul');

const near=(a,b)=>assert(Math.abs(a-b)<1e-9,`${a} differs from ${b}`);
function check({rings,centers,faces}){
  // Opposite samples recover the camera-space center independently of the
  // projection. A radius must stay in the plane perpendicular to the bone.
  const midpoints=rings.map(r=>r[0].map((x,i)=>(x+r[r.length/2][i])/2));
  const axis=midpoints.at(-1).map((x,i)=>x-midpoints[0][i]);
  rings.forEach((ring,k)=>{
    const center=midpoints[k];
    near(centers[k][0],640+900*center[0]/center[2]);
    near(centers[k][1],480+900*center[1]/center[2]);
    const radius=j=>ring[j].map((x,i)=>x-center[i]);
    const major=Math.hypot(...radius(0));
    for(let j=0;j<ring.length;j++){
      const delta=radius(j),theta=j*2*Math.PI/ring.length;
      near(delta.reduce((sum,d,i)=>sum+d*axis[i],0),0);
      near(Math.hypot(...delta),major*Math.hypot(Math.cos(theta),.72*Math.sin(theta)));
    }
  });
  assert(faces.length>0);
  for(const {normal} of faces)near(Math.hypot(...normal),1);
}

for(const state of [{},{remaining:.45},{remaining:.37},{blocking:1},{digging:.25},{rite:true}]){
  pose(state).grips.forEach((hand,index)=>{
    const left=index===0,{elbow}=forearm(hand,left);
    check(upperArmMesh(elbow,left));
    check(forearmMesh(hand,elbow));
  });
}

// Beyond the normal grip envelope the projected fallback lacks camera depth.
// Keep the reference width of the padded forearm even on that path.
const distant={x:-500,y:400},fallback=forearm(distant,false);
assert.equal(fallback.elbow.z,undefined);
const padding=forearmMesh(distant,fallback.elbow);
check(padding);
padding.rings.forEach((ring,k)=>{
  const diameter=ring[0].map((v,i)=>v-ring[ring.length/2][i]);
  near(Math.hypot(...diameter)/2,[49,58,66,49][k]*1.3/900);
});
