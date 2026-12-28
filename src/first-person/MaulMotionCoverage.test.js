'use strict';
const assert=require('node:assert/strict');
const {targetAlpha,targetCoverage}=require('../../tools/maul-motion-review');
const data=new Uint8ClampedArray(7*7*4),image={data,width:7,height:7};
const alpha=(x,y,a)=>{data[(y*7+x)*4+3]=a;};
alpha(3,3,255);alpha(4,3,128);alpha(2,3,127);alpha(0,0,255);
assert.deepEqual(targetAlpha(image,3,3,1),{covered:2,samples:5});
assert.deepEqual(targetAlpha(image,3,3,1,255),{covered:1,samples:5});
assert.deepEqual(targetAlpha(image,0,0,1),{covered:1,samples:3});
assert.deepEqual(targetAlpha(image,-9,-9,1),{covered:0,samples:0});
// Exercise all profiles, endpoints and contact aggregation independently
// of native Canvas; real raster evidence is emitted by the review tool.
let state,draws=0,composites=0;
function canvas(width,height){
  return {width,height,getContext:()=>({clearRect(){},drawImage(){composites++;},
    getImageData(){const data=new Uint8ClampedArray(width*height*4);
      if(Math.round(state.time*1000)===200)data[((height/2)*width+width/2)*4+3]=255;
      return {data,width,height};}})};
}
const api={timing:{duration:.57},pose(s){state=s;return s;},draw(){draws++;}};
const evidence=targetCoverage(canvas,api);
assert.equal(draws,690);assert.equal(composites,690);
for(const view of Object.values(evidence.results))for(const rows of Object.values(view.profiles)){
  assert.equal(rows.length,9);
  assert.equal(rows[1].contact,1);assert.equal(rows[1].peak,1);assert.equal(rows[1].total,1);
  assert.equal(rows[0].total,0);
}
assert.equal(state.remaining,0);
console.log('Alpha threshold, clipping and 690 deterministic coverage frames passed');
