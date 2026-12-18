'use strict';
const assert=require('node:assert/strict');
require('./Software');

const sky=[31,83,147],tint=[.32,.73,1.4];
const canvas={width:32,height:32,getContext:()=>ctx};
const ctx={
  createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),
  putImageData(frame){this.frame=frame;}
};
const camera={eye:[0,0,0],right:[1,0,0],up:[0,0,1],forward:[0,1,0],scale:[1,1],mist:sky.map(c=>c/255)};
const texels={shade:[27,64,95,173],light:[205,106,88,212],masked:[255,255,255,5]};
const renderer=MacarSoftware(canvas,key=>({
  kind:key==='shade'?3:4,
  c:{width:1,height:1,getContext:()=>({getImageData:()=>({data:texels[key]})})}
}));
function layer(key,y,opacity){
  return {key,opacity,data:[[-1,-1],[1,-1],[0,1]].flatMap(([x,z])=>[x,y,z,0,0,...tint])};
}
const shade=layer('shade',2,.86),light=layer('light',4,.68);
for(const layers of [[shade],[light],[shade,light],[light,shade],[light,light],[layer('masked',1,1)],[layer('light',1,0)]]){
  renderer.draw(camera,[],layers);
  const rgb=new Uint8ClampedArray(sky);
  for(const {key,data,opacity} of layers){
    const pixel=texels[key];
    if(pixel[3]<6)continue;
    const alpha=pixel[3]*(1-data[1]**2*.0021)*opacity/255;
    for(let k=0;k<3;k++){
      rgb[k]=rgb[k]*(key==='shade'?1-alpha:1)+pixel[k]*alpha*tint[k];
    }
  }
  const centre=4*(16*canvas.width+16);
  assert.deepEqual(ctx.frame.data.slice(centre,centre+3),rgb,layers.map(l=>l.key).join(' then '));
}
