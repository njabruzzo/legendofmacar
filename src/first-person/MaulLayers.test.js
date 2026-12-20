'use strict';
const assert=require('node:assert/strict');
const {draw,pose}=require('./Maul');

const layers=[],blits=[];
function context(canvas){
  const point=(x,y)=>canvas.points?.push([x,y]);
  return new Proxy({
    canvas,createLinearGradient:()=>({addColorStop(){}}),
    moveTo:point,lineTo:point,
    translate:(x,y)=>{canvas.offset=[x,y];},
    drawImage(surface,x,y,w,h){
      blits.push(surface);
      assert.deepEqual(surface.offset,[-x,-y]);
      assert.deepEqual([surface.width,surface.height],[1.5*w,1.5*h]);
      surface.rect=[x,y,w,h];
    }
  },{get:(obj,key)=>key in obj?obj[key]:()=>{}});
}
let fail=true;
const ownerDocument={createElement(){
  const surface={
    points:[],getContext:()=>fail?null:context(surface),
    addEventListener:(name,fn)=>{if(name==='contextlost')surface.lose=fn;}
  };
  if(!fail)layers.push(surface);
  return surface;
}};
const canvas={width:1280,height:960,ownerDocument,getContext:()=>context(canvas)};
draw(canvas,pose());
assert.equal(blits.length,0);
fail=false;
draw(canvas,pose());
const [shaft,head,pads]=layers;
assert.deepEqual(blits,[shaft,head,pads,pads]);
// Both weapon layers use straight paths. Allow two units around every
// endpoint for the outline and filtering when the weapon rotates.
for(const layer of [shaft,head]){
  const [x,y,w,h]=layer.rect;
  assert(layer.points.length>0);
  for(const [u,v] of layer.points){
    assert(u>=x+2&&u<=x+w-2&&v>=y+2&&v<=y+h-2,'Weapon layer cropped');
  }
}
assert(shaft.width*shaft.height+head.width*head.height<528*960/2);
draw(canvas,pose({blocking:1}));
assert.equal(layers.length,3);
assert.deepEqual(blits.slice(-4),[shaft,head,pads,pads]);
pads.lose();
draw(canvas,pose({remaining:.3}));
assert.equal(layers.length,4);
assert.deepEqual(blits.slice(-4),[shaft,head,layers[3],layers[3]]);
shaft.lose();
draw(canvas,pose());
assert.equal(layers.length,5);
assert.deepEqual(blits.slice(-4),[layers[4],head,layers[3],layers[3]]);
head.lose();
draw(canvas,pose());
assert.equal(layers.length,6);
assert.deepEqual(blits.slice(-4),[layers[4],layers[5],layers[3],layers[3]]);
