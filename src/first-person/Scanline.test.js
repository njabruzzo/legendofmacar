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

// Slanted, textured facets with large empty prefixes. Record the complete
// pre-optimization frame sequence, including depth ties and UV boundaries.
const pattern=new Uint8ClampedArray(32*32*4);
for(let i=0;i<pattern.length;i++)pattern[i]=i%4===3?255:(i*73+(i>>7)*29)%256;
const texture={width:32,height:32,getContext:()=>({getImageData:()=>({data:pattern})})};
const textured=MacarSoftware(canvas,()=>({c:texture,kind:0,tile:true}));
const digest=require('node:crypto').createHash('sha256');
for(const shift of [0,.125,-.375]){
  const points=[[-19,0,1],[63,26,4],[61,31,2]];
  for(const order of [[0,1,2],[1,2,0],[2,0,1],[2,1,0],[1,0,2],[0,2,1]]){
    const data=order.flatMap(i=>{
      const [x,y,d]=points[i];
      return [((x+shift)/32-1)*d,d,(1-y/16)*d,i*.75,i===2?1:0,1,.7+i*.1,.9];
    });
    textured.draw(camera,[],[{key:'tiles',data},{key:'tiles',data:data.map((v,i)=>i%8===5?v*.6:v)}]);
    digest.update(pixels);
  }
}
assert.equal(digest.digest('hex'),'f25716cf1ffc9bb7130ec6c18956a52e207b9362d2191bebae5ecf0dfad62ca7');
