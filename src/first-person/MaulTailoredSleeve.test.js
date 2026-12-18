'use strict';
const assert=require('node:assert/strict');
const {pose,timing,forearm,sleeveGeometry,sleeveProfile,draw}=require('./Maul');
// A point-in-polygon check on the actual projected contour keeps the
// translucent cloth fold inside the padded sleeve throughout motion.
function inside([x,y],polygon){
  let contained=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [ax,ay]=polygon[i],[bx,by]=polygon[j];
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)contained=!contained;
  }
  return contained;
}
let cases=0;
for(const quiet of [false,true])for(const rite of [false,true])
for(let i=0;i<=100;i++){
  const t=i/100;
  for(const state of [{remaining:timing.duration*t},{blocking:t},
    {remaining:timing.duration*t,blocking:.5},{digging:timing.dig*t},
    {casting:true,remaining:timing.cast*t}]){
    const rig=pose({...state,quiet,rite,time:t,walk:.8,sway:-.7});
    for(let j=0;j<2;j++){
      const left=j===0,{elbow}=forearm(rig.grips[j],left);
      const geometry=sleeveGeometry(elbow,left),{outline,fold}=sleeveProfile(elbow,geometry);
      assert(outline.concat(fold).flat().every(Number.isFinite));
      assert.deepEqual(outline[0],geometry.near);
      assert.deepEqual(outline[9],geometry.far);
      assert.deepEqual(outline[4],geometry.shoulderNear);
      assert.deepEqual(outline[5],geometry.shoulderFar);
      assert(Math.abs(Math.hypot(outline[3][0]-outline[6][0],outline[3][1]-outline[6][1])-184)<1e-8);
      assert(Math.abs(Math.hypot(outline[12][0]-elbow.x,outline[12][1]-elbow.y)-60)<1e-8);
      assert.equal(fold.length,7);
      assert(fold.every(vertex=>inside(vertex,outline)),'Fold escaped the sleeve contour');
      cases++;
    }
  }
}
// Exercise actual draw path: the first sleeve is a single closed profile
// and a folded cloth shadow; there is no detached circular elbow fill.
let points=[],paths=[];
const ctx=new Proxy({
  beginPath(){points=[];},
  moveTo(x,y){points.push([x,y]);},
  lineTo(x,y){points.push([x,y]);},
  fill(){paths.push({points:points.slice(),fill:ctx.fillStyle});},
  createLinearGradient(){return {addColorStop(){}};}
},{get(target,key){return key in target?target[key]:(()=>{});}});
const rig=pose({blocking:1}),{elbow}=forearm(rig.grips[0],true);
const profile=sleeveProfile(elbow,sleeveGeometry(elbow,true));
draw({width:1280,height:960,getContext:()=>ctx},rig);
assert.deepEqual(paths[0].points,profile.outline);
assert.deepEqual(paths[1].points,profile.fold);
assert.equal(paths[1].fill,'#28171955');
console.log(cases+' tailored sleeve silhouette cases and actual draw path passed');
