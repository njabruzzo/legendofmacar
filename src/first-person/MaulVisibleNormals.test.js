'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('./Maul'),'utf8');
// Keep instrumentation local: other test files must see the original Math.
let normalizations=0;
const math=Object.create(Math);
Object.defineProperty(math,'hypot',{value:(...args)=>{normalizations++;return Math.hypot(...args);}});
const moduleUnderTest={exports:{}};
new Function('module','Math',source)(moduleUnderTest,math);
const {pose,timing,forearm,upperArmMesh,forearmMesh}=moduleUnderTest.exports;
let meshes=0;
function check(build){
  normalizations=0;
  const mesh=build();
  assert(mesh.faces.length>0);
  // Two normalized basis vectors plus one unit normal per visible face.
  assert.equal(normalizations,2+mesh.faces.length,'Hidden faces must not incur unit-normal work');
  for(const {normal} of mesh.faces)assert(Math.abs(Math.hypot(...normal)-1)<1e-10);
  meshes++;
}
for(const quiet of [false,true])for(const rite of [0,1])
for(let i=0;i<=30;i++){
  const t=i/30;
  for(const state of [{blocking:t},{remaining:timing.duration*t},{digging:timing.dig*t},
    {casting:true,remaining:timing.cast*t}]){
    const rig=pose({...state,quiet,rite,walk:.8,sway:-.7,time:t});
    rig.grips.forEach((hand,index)=>{
      const left=index===0,{elbow}=forearm(hand,left);
      check(()=>upperArmMesh(elbow,left));
      check(()=>forearmMesh(hand,elbow));
    });
  }
}
console.log(meshes+' sleeve meshes normalize visible faces only');
