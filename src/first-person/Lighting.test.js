'use strict';
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');
require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');
global.Chambers=require('./Chambers');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
require('./Software');

const game=new MacarWorld.Expedition(require('../campaign/maps/campaign-levels.json'),null,()=>.7);
const mesh=MacarStone.build(game);
const opening=mesh.batches.filter(o=>o.ix===0&&o.other==null);
let warm=0,cold=0;
for(const {data:v} of opening){
  assert(v.every(Number.isFinite));
  for(let i=0;i<v.length;i+=8){
    const r=v[i+5],b=v[i+7];
    if(r>1&&r>b*1.3)warm++;
    if(b>1&&b>r*1.3)cold++;
  }
}
assert(warm>100&&cold>100,'Both warm bounce and cold fill must reach the opening hall');

// A two-colour surface spans the screen. Interpolation must survive the
// CPU path and every pixel outside it must match the clearing colour.
let image;
const ctx={
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData:frame=>{image=frame.data;},
  getImageData:()=>({data:new Uint8ClampedArray([150,150,150,255])})
};
const canvas={width:32,height:32,getContext:()=>ctx};
const renderer=MacarSoftware(canvas,()=>({c:{...canvas,width:1,height:1},kind:0,tile:false}));
const q=MacarStone.batches();
q.quad('test',[-1,2,-1],[1,2,-1],[1,2,1],[-1,2,1],[1,.5,.1]);
const scene=q.finish();
for(let i=0;i<scene[0].data.length;i+=8){
  if(scene[0].data[i]>0)scene[0].data.set([.1,.5,1],i+5);
}
renderer.draw({eye:[0,0,0],forward:[0,1,0],right:[1,0,0],up:[0,0,1],scale:[1,1],mist:[.1,.2,.3]},scene,[]);
assert.deepEqual(Array.from(image.slice(0,4)),[26,51,76,255]);
const sample=x=>image.slice(4*(16*32+x),4*(16*32+x+1));
assert(sample(11)[0]>sample(11)[2]&&sample(21)[0]<sample(21)[2]);
assert(Math.abs(sample(16)[0]-sample(16)[2])<2);
console.log('Hall bounce, finite meshes, software colour interpolation and fog clear passed.');
