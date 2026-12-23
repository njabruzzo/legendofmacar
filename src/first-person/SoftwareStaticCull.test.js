'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('./Software'),'utf8');

function fixture(source){
  const root={},reads=[],frames=[];
  new Function('globalThis',source)(root);
  const canvas={width:24,height:20,getContext(){return {
    createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},
    putImageData(frame){frames.push(Array.from(frame.data));}
  };}};
  const software=root.MacarSoftware(canvas,key=>{
    reads.push(key);
    const kind=key==='spirit'?5:key==='light'?4:key==='shadow'?3:1;
    return {kind,tile:false,c:{width:1,height:1,getContext(){return {
      getImageData(){return {data:new Uint8ClampedArray([210,160,90,255])};}
    };}}};
  });
  return {canvas,software,reads,frames};
}
const triangle=new Float32Array([
  -.6,2,-.5,0,0,1,1,1,
   .6,2,-.5,1,0,1,1,1,
   0,2,.5,.5,1,1,1,1
]);
const behind=Float32Array.from(triangle,(v,i)=>i%8===1?-2:v);
const camera={eye:[0,0,0],right:[1,0,0],up:[0,0,1],forward:[0,1,0],scale:[2,2],mist:[.1,.2,.3]};
const wall={key:'stone',data:triangle},hidden={key:'hidden',data:behind};
const base=fixture(source),candidate=fixture(source);
for(let i=0;i<3;i++){
  base.software.draw(camera,[wall],[]);
  candidate.software.draw(camera,[hidden,wall],[]);
  assert.deepEqual(candidate.frames[i],base.frames[i],'Rejected geometry must not change pixels');
}
assert.deepEqual(candidate.reads,['stone'],'Behind-camera static geometry must not load textures');
// Turn to face the previously hidden wall: lazy loading must not lose it.
camera.forward=[0,-1,0];camera.right=[-1,0,0];
candidate.software.draw(camera,[hidden,wall],[]);
const turned=fixture(source);
turned.software.draw(camera,[hidden],[]);
assert.deepEqual(candidate.frames[3],turned.frames[0],'Newly visible wall must render');
assert.deepEqual(candidate.reads,['stone','hidden']);
assert(candidate.frames[3].some((v,i)=>i%4===0&&v!==26),'Visible wall must differ from fog');
// Near plane crossing still requires material and interpolation.
const cut=Float32Array.from(triangle);cut[1]=.04;
const clipped={key:'clipped',data:cut};
camera.forward=[0,1,0];camera.right=[1,0,0];
candidate.software.draw(camera,[clipped],[]);
assert(candidate.reads.includes('clipped'));
assert(candidate.frames[4].some((v,i)=>i%4===0&&v!==26),'Clipped wall must render');
console.log('Static material readback deferred until geometry survives clipping.');
