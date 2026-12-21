'use strict';
const assert=require('node:assert/strict');
const {pose,draw}=require('./Maul');
let count=0;
for(const rite of [0,1])for(let ms=0;ms<=120;ms++){
  const rig=pose({rite,blocking:ms/120});
  const wrists=[];
  let path=[],contact=0,skin=false;
  const ctx=new Proxy({
    createLinearGradient(){
      const colors=[];
      return {colors,addColorStop(_,color){colors.push(color);}};
    },
    beginPath(){path=[];},
    moveTo(x,y){path.push([x,y]);},
    lineTo(x,y){path.push([x,y]);},
    quadraticCurveTo(){skin=true;},
    fill(){
      if(this.fillStyle?.colors?.[0]==='#17100cb0')contact++;
      if(this.fillStyle?.colors?.includes('#ffe09a')&&path[0]?.[1]===34){
        assert(!skin,'Keep both palms above the cuff');
        wrists.push([path[0][0],contact]);
      }
    }
  },{get:(o,k)=>o[k]??(()=>{})});
  draw({width:1280,height:960,getContext:()=>ctx},rig);
  assert.deepEqual(wrists,[[-38,0],[-32,4]],'Rear wrist lip must cover the shaft below the hand');
  count++;
}
console.log(count+' rear wrist overlaps checked');
