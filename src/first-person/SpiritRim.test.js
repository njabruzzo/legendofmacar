'use strict';
const assert=require('node:assert/strict');
require('./Software');
const ctx={
  createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),
  getImageData:()=>({data:[50,50,50,255]}),
  putImageData(frame){this.frame=frame;}
};
const canvas={width:32,height:32,getContext:()=>ctx};
const renderer=MacarSoftware(canvas,kind=>({kind,c:{...canvas,width:1,height:1}}));
const camera={eye:[0,0,0],right:[1,0,0],up:[0,0,1],forward:[0,1,0],scale:[1,1],mist:[0,0,0]};
function green(slope,opacity=1,reverse=false,kind=5){
  const points=[[-.5,-.5],[.5,-.5],[0,1]];
  if(reverse)points.reverse();
  const data=points.flatMap(([x,z])=>[x,3+x*slope,z,0,0,1,1,1]);
  renderer.draw(camera,[],[{key:kind,data,opacity}]);
  return ctx.frame.data[(16*32+16)*4+1];
}
assert(green(5)>green(0)+20,'Grazing facets catch the spirit rim');
assert.equal(green(5),green(5,1,true));
assert.equal(green(5,0),0);
assert(green(5,.37)<green(0),'A faded spirit stays translucent');
assert.equal(green(5,1,false,2),green(0,1,false,2));
// The nearest vertex is at the eye. Both clipped triangles must retain
// the original facet's rim in either winding.
assert(green(6)>green(0)+20);
assert.equal(green(6),green(6,1,true));
