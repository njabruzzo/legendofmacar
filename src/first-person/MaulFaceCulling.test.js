'use strict';
const assert=require('node:assert/strict');
const {pose,forearm,upperArmMesh,forearmMesh}=require('./Maul');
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
