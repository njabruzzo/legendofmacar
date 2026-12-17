'use strict';
const assert=require('node:assert/strict');
require('./Software');
const surface={width:48,height:32};
function renderer(){
  const ctx={
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:frame=>{ctx.pixels=frame.data.slice();},
    getImageData:()=>({data:new Uint8ClampedArray([207,193,187,255])})
  };
  surface.getContext=()=>ctx;
  const view=MacarSoftware(surface,key=>({kind:key==='ghost'?5:0,c:{width:1,height:1,getContext:()=>ctx}}));
  return {reset:view.reset,frame(...args){view.draw(...args);return ctx.pixels;}};
}
const camera={eye:[0,0,0],forward:[0,1,0],right:[1,0,0],up:[0,0,1],scale:[1,1],mist:[.1,.2,.3]};
function triangle(y,color,key='wall'){
  return {key,data:[[-1,-1],[1,-1],[0,1]].flatMap(([x,z])=>[x,y,z,0,0,...color])};
}
const wall=triangle(2,[1,0,0]),stone=triangle(2,[0,1,0]);
const actor=triangle(1,[0,1,0]),occluded=triangle(3,[0,0,1]),ghost=triangle(1,[1,1,1],'ghost');
const view=renderer(),scene=[wall];
let reads=0;
const x=wall.data[0];
Object.defineProperty(wall.data,0,{get(){reads++;return x;}});
function compare(animated=[]){
  const expected=renderer().frame(camera,scene,animated);
  const before=reads;
  const actual=view.frame(camera,scene.slice(),animated);
  assert.deepEqual(actual,expected,'Composited pixels must match a cold render');
  return reads-before;
}
compare();
compare([actor]);
assert.equal(compare([occluded]),0,'Stationary geometry is skipped, retaining depth');
assert.equal(compare([ghost]),0,'Ghost blends with the wall, not the previous frame');
assert.equal(compare(),0,'No ghost trails');
function invalidate(){
  assert(compare()>0,'A different view must rasterize its walls again');
  compare([actor]);
  assert.equal(compare([ghost]),0);
}
for(const key of ['eye','forward','right','up','scale','mist']){
  camera[key][0]+=.15;
  invalidate();
}
scene.push(stone);invalidate();
scene.reverse();invalidate();
scene[0]=triangle(2,[.2,.4,.1]);invalidate();
surface.width=40;invalidate();
view.reset();invalidate();
console.log('Stationary masonry, moving actors, depth, fog, resize and reset match uncached rendering.');
