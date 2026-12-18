'use strict';
const assert=require('node:assert/strict');
require('./Software');
let pixels;
const context={
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData:frame=>{pixels=frame.data;},
  getImageData:()=>({data:new Uint8ClampedArray([255,255,255,255])})
};
const canvas={width:64,height:32,getContext:()=>context};
const draw=MacarSoftware(canvas,()=>({c:{...canvas,width:1,height:1},kind:0,tile:false}));
const camera={eye:[0,0,0],forward:[0,1,0],right:[1,0,0],up:[0,0,1],scale:[1,1],mist:[0,0,0]};
const vertex=([x,y])=>[x/32-1,1,1-y/16,0,0,1,1,1];
const edge=([x,y],[u,v],i,j)=>(u-x)*(j-y)-(v-y)*(i-x);
// Each possible left and right edge must let us enter the span, keep
// both boundary pixels and discard only the part past the far edge.
for(const corners of [
  [[3,4],[60,7],[26,27]],
  [[-25,9],[75,9],[3,24]],
  [[5,29],[5,1],[57,29]],
  [[62,0],[2,29],[2,30]]
]){
  for(const [a,b,c] of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]].map(order=>order.map(i=>corners[i]))){
    draw.draw(camera,[{key:'white',data:[a,b,c].flatMap(vertex)}],[]);
    for(let y=0;y<32;y++)for(let x=0;x<64;x++){
      const s=edge(a,b,x,y),t=edge(b,c,x,y),u=edge(c,a,x,y);
      const inside=Math.min(s,t,u)>=0||Math.max(s,t,u)<=0;
      assert.equal(pixels[4*(64*y+x)]>0,inside,'Triangle coverage at '+x+', '+y);
    }
  }
}
console.log('Software scanline coverage passed both windings, clipped spans and narrow triangles.');

// A subpixel facet can survive the frustum but cover no sample centres.
// Neither winding should need its UVs or tint.
for(const points of [[[3.1,1],[3.9,2],[3.4,28]],[[2,5.2],[50,5.3],[7,5.8]]]){
  for(const order of [points,points.slice().reverse()]){
    const data=order.flatMap(vertex);
    for(let i=0;i<data.length;i++)if(i%8>=3){
      Object.defineProperty(data,i,{get(){assert.fail('Read attributes of an empty span');}});
    }
    draw.draw(camera,[],[{key:'white',data}]);
  }
}
