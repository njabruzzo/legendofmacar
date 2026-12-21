'use strict';
const assert=require('node:assert/strict');
const {pose,timing,aimPose,forearm,upperArmMesh,forearmMesh,limbOutline}=require('./Maul');
// Compare ordered paths, not just their area. A warm cache must reproject
// the current vertices, and a changed face mask must rebuild the topology.
let meshes=0;
for(const quiet of [false,true])for(const rite of [0,.5,1])for(let i=0;i<=32;i++){
  const t=i/32;
  for(const state of [{remaining:timing.duration*t},{blocking:t},
    {remaining:timing.duration*t,blocking:.5},{digging:timing.dig*t},
    {casting:true,remaining:timing.cast*t},{remaining:0,blocking:0}]){
    const rig=pose({...state,quiet,rite,time:t,walk:.8,sway:-.7});
    for(let j=0;j<2;j++){
      const hand=rig.grips[j],left=j===0,{elbow}=forearm(hand,left);
      for(const [reference,paint] of [
        [upperArmMesh(elbow,left,false),upperArmMesh(elbow,left,false,j)],
        [forearmMesh(hand,elbow,false),forearmMesh(hand,elbow,false,j+2)]]){
        assert.deepEqual(paint.outline,limbOutline(reference.faces));
        assert.deepEqual(paint.rings,reference.rings);
        assert.deepEqual(paint.centers,reference.centers);
        meshes++;
      }
      // Even a different topology using the same slot must invalidate it.
      const shared=forearmMesh(hand,elbow,false,j);
      assert.deepEqual(shared.outline,limbOutline(forearmMesh(hand,elbow,false).faces));
      assert.deepEqual(upperArmMesh(elbow,left,false,j).outline,
        limbOutline(upperArmMesh(elbow,left,false).faces));
    }
  }
}
assert.equal(meshes,4752);
console.log(meshes+' exact ordered sleeve paths; cross-profile slot invalidation passed');

// Aim changes the visible face mask during attacks and guard transitions.
let aimedMeshes=0;
for(const quiet of [false,true])for(let i=0;i<=40;i++){
  const t=i/40;
  for(const state of [{remaining:timing.duration*t},{blocking:t},
    {casting:true,remaining:timing.cast*t},{digging:timing.dig*t}]){
    const rig=pose({...state,quiet,rite:.5,time:t,walk:.8,sway:-.7});
    aimPose(rig,60*Math.sin(t*7),-35*t,.2*Math.cos(t*9),t);
    for(let j=0;j<2;j++){
      const hand=rig.grips[j],left=j===0,{elbow}=forearm(hand,left);
      for(const [diagnostic,paint] of [
        [upperArmMesh(elbow,left,true),upperArmMesh(elbow,left,false,j)],
        [forearmMesh(hand,elbow,true),forearmMesh(hand,elbow,false,j+2)]]){
        assert.deepEqual(paint.outline,limbOutline(diagnostic.faces));
        assert.deepEqual(paint.rings,diagnostic.rings);
        assert.deepEqual(paint.centers,diagnostic.centers);
        aimedMeshes++;
      }
    }
  }
}
assert.equal(aimedMeshes,1312);
console.log(aimedMeshes+' exact aimed sleeve paths');

// Alternate distinct aimed poses and return to the first. Direction buffers
// must remain local and preserve every previously returned mesh vertex.
const retainedRig=pose({blocking:.7,quiet:true});
const retainedElbow=forearm(retainedRig.grips[0],true).elbow;
const retainedMesh=upperArmMesh(retainedElbow,true,true);
const retainedSnapshot=JSON.stringify(retainedMesh);
for(let i=0;i<64;i++){
  const rig=pose({remaining:timing.duration*i/64,blocking:i%2*.6,time:i/11});
  aimPose(rig,70*Math.sin(i),-45,.2*Math.cos(i),.8);
  const hand=rig.grips[1],{elbow}=forearm(hand,false);
  assert.deepEqual(forearmMesh(hand,elbow,false,3).rings,forearmMesh(hand,elbow,true).rings);
  assert.equal(JSON.stringify(retainedMesh),retainedSnapshot);
}
assert.deepEqual(upperArmMesh(retainedElbow,true,true),retainedMesh);
console.log('64 alternating aimed poses retained original mesh precision');

// Revisit and evict masks using a single shared slot. Cached contours must
// remain ordered and use current projected vertices, even after a reversal.
const revisited=Array.from({length:48},(_,i)=>{
  const rig=pose({remaining:timing.duration*i/48,blocking:i%3*.4,time:i/9});
  aimPose(rig,65*Math.sin(i),-30,.2*Math.cos(i),.8);
  return rig;
});
for(const rig of [...revisited,...revisited.slice().reverse(),...revisited]){
  for(let j=0;j<2;j++){
    const hand=rig.grips[j],left=j===0,{elbow}=forearm(hand,left);
    assert.deepEqual(upperArmMesh(elbow,left,false,0).outline,
      limbOutline(upperArmMesh(elbow,left,false).faces));
    assert.deepEqual(forearmMesh(hand,elbow,false,0).outline,
      limbOutline(forearmMesh(hand,elbow,false).faces));
  }
}
console.log('576 revisited and evicted contour comparisons passed');

// Returned projected contours must not alias private topology or another
// mesh after the same slot is used with both ring counts.
for(const rig of revisited){
  for(let j=0;j<2;j++){
    const hand=rig.grips[j],left=j===0,{elbow}=forearm(hand,left);
    const expected=limbOutline(upperArmMesh(elbow,left,false).faces);
    const paint=upperArmMesh(elbow,left,false,0);
    assert.deepEqual(paint.outline,expected);
    if(paint.outline.length)paint.outline[0][0][0]+=100;
    forearmMesh(hand,elbow,false,0);
    assert.deepEqual(upperArmMesh(elbow,left,false,0).outline,expected);
  }
}
console.log('96 projected contours remain isolated from reused topology');

// A forearm viewed directly down its camera-space axis still needs a
// finite cross-section in both depth directions and in the paint path.
for(const z of [1.05,1.7]){
  const hand={x:640,y:480},elbow={x:640,y:480,z};
  const diagnostic=forearmMesh(hand,elbow,true);
  assert.ok(diagnostic.rings.flat(2).every(Number.isFinite));
  assert.ok(diagnostic.centers.flat().every(Number.isFinite));
  assert.ok(diagnostic.faces.length>0);
  for(const face of diagnostic.faces){
    assert.ok(face.points.flat().every(Number.isFinite));
    assert.ok(face.normal.every(Number.isFinite));
  }
  const paint=forearmMesh(hand,elbow,false,2);
  assert.deepEqual(paint.outline,limbOutline(diagnostic.faces));
  assert.ok(paint.outline.flat(2).every(Number.isFinite));
}
console.log('camera-axis forearms retain finite projected geometry');

// Compare fast planar-facing paint to the original centroid diagnostic
// through wide aims, both motion modes and mixed guard/swing states.
let planarChecks=0;
for(let i=0;i<160;i++){
  const t=i/160;
  for(const state of [{remaining:timing.duration*t},{blocking:t},
    {casting:true,remaining:timing.cast*t},{digging:timing.dig*t},
    {remaining:timing.duration*t,blocking:.7}]){
    const rig=pose({...state,quiet:i%3===0,rite:i%2,time:i/15,walk:.8,sway:-.7});
    aimPose(rig,160*Math.sin(i),-80,.35*Math.cos(i),.8);
    for(let j=0;j<2;j++){
      const hand=rig.grips[j],left=j===0,{elbow}=forearm(hand,left);
      assert.deepEqual(upperArmMesh(elbow,left,false,j).outline,
        limbOutline(upperArmMesh(elbow,left,true).faces));
      assert.deepEqual(forearmMesh(hand,elbow,false,j+2).outline,
        limbOutline(forearmMesh(hand,elbow,true).faces));
      planarChecks+=2;
    }
  }
}
assert.equal(planarChecks,3200);
console.log(planarChecks+' wide-aim planar facing comparisons passed');

// Projected ring centers are consumed by the animated cloth folds.
 // Check their precise camera transform and independence from later meshes.
{
  const unproject=(p,z)=>[(p.x-640)*z/900,(p.y-480)*z/900,z];
  const expected=(start,end,t)=>{
    const [x,y,z]=start.map((v,i)=>v+t*(end[i]-v));
    return [640+900*x/z,480+900*y/z];
  };
  for(let i=0;i<=40;i++){
    const t=i/40,rig=pose({remaining:timing.duration*t,blocking:1-t,time:t});
    aimPose(rig,70*Math.sin(i),-40*Math.cos(i),.25*Math.cos(i),.8);
    for(let j=0;j<2;j++){
      const hand=rig.grips[j],left=j===0,{elbow}=forearm(hand,left);
      const e=unproject(elbow,elbow.z??1.35),h=unproject(hand,1.3);
      const shoulder=unproject({x:left?450:1240,y:1080},1);
      const upper=upperArmMesh(elbow,left,false,j),lower=forearmMesh(hand,elbow,false,j+2);
      assert.deepEqual(upper.centers,[-.13,0,.22,.56,1].map(t=>expected(e,shoulder,t)));
      assert.deepEqual(lower.centers,[.53,.72,.94,1.08].map(t=>expected(h,e,t)));
      const snapshot=JSON.stringify(upper.centers);
      upperArmMesh({x:640,y:480,z:1.7},!left,false,j);
      assert.equal(JSON.stringify(upper.centers),snapshot);
    }
  }
  console.log('164 exact projected center paths; 82 retained center checks');
}
