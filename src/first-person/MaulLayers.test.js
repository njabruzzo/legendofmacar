'use strict';
const assert=require('node:assert/strict');
const {draw,pose}=require('./Maul');

const layers=[],blits=[];
function context(canvas){
  return new Proxy({
    canvas,createLinearGradient:()=>({addColorStop(){}}),
    drawImage:surface=>blits.push(surface)
  },{get:(obj,key)=>key in obj?obj[key]:()=>{}});
}
let fail=true;
const ownerDocument={createElement(){
  const surface={
    getContext:()=>fail?null:context(surface),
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
const [shaft,pads]=layers;
assert.deepEqual(blits,[shaft,pads,pads]);
draw(canvas,pose({blocking:1}));
assert.equal(layers.length,2);
assert.deepEqual(blits.slice(-3),[shaft,pads,pads]);
pads.lose();
draw(canvas,pose({remaining:.3}));
assert.equal(layers.length,3);
assert.deepEqual(blits.slice(-3),[shaft,layers[2],layers[2]]);
shaft.lose();
draw(canvas,pose());
assert.equal(layers.length,4);
assert.deepEqual(blits.slice(-3),[layers[3],layers[2],layers[2]]);
