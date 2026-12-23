'use strict';
const assert=require('node:assert/strict');
require('./Software');
let pixels;
const ctx={
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData:frame=>{pixels=frame.data.slice();},
  getImageData:()=>({data:new Uint8ClampedArray([207,193,187,255])})
};
const renderer=MacarSoftware({width:64,height:48,getContext:()=>ctx},key=>({
  kind:key==='ghost'?5:0,c:{width:1,height:1,getContext:()=>ctx}
}));
const cam={eye:[0,0,0],forward:[0,1,0],right:[1,0,0],up:[0,0,1],scale:[1,1],mist:[.1,.2,.3]};
function triangle(y,color,key='ghost',opacity=1,offset=0){
  return {key,opacity,data:[[-1,-1],[1,-1],[0,1]].flatMap(([x,z])=>[(x+offset)*y,y,z*y,0,0,...color])};
}
function render(scene,animated){
  renderer.draw(cam,scene,animated);
  return pixels;
}
let cases=0;
for(const distance of [.12,.3,1,2])for(const opacity of [.2,.5,1])
for(const offset of [-.2,0,.2])for(const wall of [[],[triangle(4,[1,0,0],'wall')]]){
  const front=triangle(distance,[1,0,0],'ghost',0,offset);
  const rear=triangle(distance+.4,[0,1,1],'ghost',opacity);
  const expected=render(wall,[rear]);
  for(const groups of [[front,rear],[rear,front],[front,front,rear]]){
    assert.deepEqual(render(wall,groups),expected,'Fully faded geometry must not occlude or erase a visible spirit');
    cases++;
  }
}
console.log('Invisible spirit composition: '+cases+' pixel-identical frames');
