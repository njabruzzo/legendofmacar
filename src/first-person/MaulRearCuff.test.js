'use strict';
const assert=require('node:assert/strict');
const {pose,draw}=require('./Maul');
let count=0;
for(const rite of [0,1])for(let ms=0;ms<=120;ms++){
  const rig=pose({rite,blocking:ms/120});
  const wrists=[],flatEdges=[];
  let path=[],contact=0,skin=false;
  const ctx=new Proxy({
    createLinearGradient(){
      const colors=[];
      return {colors,addColorStop(_,color){colors.push(color);}};
    },
    beginPath(){path=[];},
    moveTo(x,y){path.push([x,y]);},
    lineTo(x,y){path.push([x,y]);},
    quadraticCurveTo(x,y,u,v){skin=true;path.push([u,v]);},
    fill(){
      if(this.fillStyle?.colors?.[0]==='#17100cb0')contact++;
      // A four-corner skin path is a heel. Measure the straight segment
      // between its two rounded corners where it meets the metal cuff.
      if(this.fillStyle?.colors?.[0]==='#cc915d'&&path.length===8){
        flatEdges.push(Math.hypot(path[3][0]-path[4][0],path[3][1]-path[4][1]));
      }
      if(this.fillStyle?.colors?.includes('#ffe09a')&&path[0]?.[1]===34){
        assert(!skin,'Keep both palms above the cuff');
        wrists.push([path[0][0],contact]);
      }
    }
  },{get:(o,k)=>o[k]??(()=>{})});
  draw({width:1280,height:960,getContext:()=>ctx},rig);
  assert.deepEqual(wrists,[[-38,0],[-32,4]],'Rear wrist lip must cover the shaft below the hand');
  assert.equal(flatEdges.length,2);
  assert(flatEdges[0]>27&&flatEdges[0]<28,'Keep the front heel unchanged');
  assert(flatEdges[1]>10&&flatEdges[1]<12,'Round the rear heel but retain a seated wrist');
  count++;
}
console.log(count+' rear wrist overlaps checked');
