'use strict';
const assert=require('node:assert/strict');
const {draw,pose}=require('./Maul');

// Inspect the actual quadratic outlines before mirroring the second grip.
// Test across the shaft instead of inferring contact from bounding boxes.
function extent(outline,x){
  const cut=[];
  outline.forEach(([u,v],i)=>{
    const [s,t]=outline[(i+1)%outline.length];
    if((s>x)!==(u>x))cut.push(v+(t-v)*(x-u)/(s-u));
  });
  assert.equal(cut.length,2,'Pad must cross the grip');
  return cut.sort((a,b)=>a-b);
}
const overlap=([a,b],[c,d])=>Math.min(b,d)-Math.max(a,c);
let path,parts;
const ctx=new Proxy({
  createLinearGradient(){return {addColorStop(){}};},
  beginPath(){path=[];},
  moveTo(x,y){path.push([x,y]);},
  lineTo(x,y){path.push([x,y]);},
  quadraticCurveTo(u,v,x,y){
    const [a,b]=path.at(-1);
    for(let i=1;i<=4;i++){
      const t=i/4,s=1-t;
      path.push([s*s*a+2*s*t*u+t*t*x,s*s*b+2*s*t*v+t*t*y]);
    }
    if(path.length===5)parts.push(path);
  }
},{get:(o,k)=>o[k]??(()=>{})});
for(const state of [{},{blocking:.25},{blocking:.5},{blocking:1},{remaining:.55},{remaining:.41},{remaining:.37},{remaining:.30},{remaining:.15},{remaining:.01},{remaining:.58,casting:true},{remaining:.25,casting:true},{digging:.24},{remaining:.52,interruptedDig:.24},{remaining:.37,quiet:true},{remaining:.37,blocking:.5}]){
  parts=[];
  draw({width:1280,height:960,getContext:()=>ctx},pose(state));
  assert.equal(parts.length,14);
  for(const offset of [0,7]){
    const [index,middle,ring,little,thumb]=parts.slice(offset+2,offset+7);
    const palm=parts[offset+1];
    assert(palm.every(([x,y])=>Math.hypot(x,y)<42),'Palm remains within the clearance radius');
    // Keep the three long finger pads backed by one palm silhouette
    // beyond the shaft, where a gap previously separated their distal ends.
    for(let x=20;x<=24;x++){
      const span=extent(palm,x);
      for(const pad of x===24?[middle,ring]:[index,middle,ring]){
        assert(overlap(span,extent(pad,x))>0,'Continuous backing beneath the outer pads');
      }
    }
    for(let x=12;x<=17;x++){
      assert(overlap(extent(palm,x),extent(little,x))>0,'Little finger remains backed by the palm');
    }
    for(const pad of [index,middle,ring,little,thumb]){
      assert(pad.every(([x,y])=>Math.hypot(x,y)<42),'Hand inside the camera clearance radius');
    }
    for(let x=-12;x<=12;x++){
      const slices=[index,middle,ring,little].map(pad=>extent(pad,x));
      for(let i=1;i<4;i++)assert(overlap(slices[i-1],slices[i])>=0,'No exposed wood between fingers');
    }
    for(let x=-3;x<=7;x++){
      const tip=extent(thumb,x);
      assert(overlap(tip,extent(index,x))>0);
      assert(overlap(tip,extent(middle,x))>6,'Thumb must reach across the middle finger');
      // Allow the adjoining ink outlines to meet at the top of the ring finger.
      assert(overlap(tip,extent(ring,x))<1,'Keep the body of the ring finger exposed');
    }
  }
}
console.log('Opposing thumbs and four closed fingers on both grips');
