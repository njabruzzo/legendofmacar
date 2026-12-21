'use strict';
const assert=require('node:assert/strict');
const {pose,forearm,upperArmMesh,forearmMesh,timing}=require('./Maul');
let cases=0,faces=0;
for(const rite of [0,.5,1])for(const quiet of [false,true])
for(const sway of [-1,0,1])for(let i=0;i<=60;i++){
  const t=i/60;
  for(const state of [{blocking:t},{remaining:timing.duration*t},{digging:timing.dig*t},{casting:true,remaining:timing.cast*t}]){
    const rig=pose({...state,rite,quiet,sway,walk:sway,time:t});
    for(let j=0;j<2;j++){
      const hand=rig.grips[j],left=j===0,arm=forearm(hand,left);
      for(const make of [normals=>upperArmMesh(arm.elbow,left,normals),normals=>forearmMesh(hand,arm.elbow,normals)]){
        const full=make(true),paint=make(false);
        assert.deepEqual(paint.centers,full.centers);
        assert.deepEqual(paint.rings,full.rings);
        assert.equal(paint.faces.length,full.faces.length);
        for(let k=0;k<full.faces.length;k++){
          assert(full.faces[k].normal.every(Number.isFinite),'Geometry inspection retains finite normals');
          assert.equal('normal' in paint.faces[k],false,'Paint must not normalize visible faces');
          assert.deepEqual(paint.faces[k].points,full.faces[k].points);
          faces++;
        }
        cases++;
      }
    }
  }
}
console.log(cases+' matched limb meshes; '+faces+' exact visible polygons without paint normals');
