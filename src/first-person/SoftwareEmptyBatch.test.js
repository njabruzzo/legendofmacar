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
  -0.6,2,-0.5,0,0,1,1,1,
   0.6,2,-0.5,1,0,1,1,1,
   0,2,0.5,0.5,1,1,1,1
]);
const groups=['stone','spirit','light','shadow'].map(key=>({key,data:triangle}));
const empty=['empty-wall','empty-actor','empty-effect','empty-spirit'].map(key=>({key,data:new Float32Array(0)}));
const base=fixture(source),withEmpty=fixture(source);
const camera={eye:[0,0,0],right:[1,0,0],up:[0,0,1],forward:[0,1,0],scale:[2,2],mist:[0.1,0.2,0.3]};
const scene=[groups[0]],animated=groups.slice(1);
const extraScene=[empty[0],...scene],extraAnimated=[empty[1],...animated,empty[2],empty[3]];
for(let i=0;i<5;i++){
  if(i===2)camera.eye[0]=0.1;
  if(i===3){base.canvas.width=withEmpty.canvas.width=30;base.canvas.height=withEmpty.canvas.height=22;}
  base.software.draw(camera,scene,animated);
  withEmpty.software.draw(camera,extraScene,extraAnimated);
  assert.deepEqual(withEmpty.frames[i],base.frames[i],'Empty geometry must not change pixels, frame '+i);
}
assert.deepEqual(withEmpty.reads,base.reads,'Empty geometry must not load textures');
assert.equal(base.reads.length,4);
assert(base.frames[0].some((v,i)=>i%4===0&&v!==26),'Exercise visible geometry, not just the fog clear');
console.log('Empty software batches skip texture readback without changing rendered pixels.');
