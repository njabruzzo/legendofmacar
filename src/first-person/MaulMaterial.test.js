'use strict';
const assert=require('node:assert/strict');
const api=require('./Maul');
function record(api,state,width=1280){
  const calls=[];
  const ctx={};
  for(const name of ['beginPath','lineTo','quadraticCurveTo','bezierCurveTo','moveTo','closePath','fill','stroke','save','restore','scale','translate','rotate','arc','clip','clearRect']){
    ctx[name]=(...args)=>calls.push([name,...args,ctx.fillStyle,ctx.strokeStyle,ctx.lineWidth]);
  }
  ctx.createLinearGradient=(...args)=>{
    const gradient={addColorStop:(...stop)=>calls.push(['stop',...stop])};
    calls.push(['gradient',...args]);return gradient;
  };
  api.draw({width,height:width*.75,getContext:()=>ctx},api.pose(state));
  return calls;
}
let count=0;
for(const state of [{},{remaining:.45},{remaining:.37},{remaining:.22},{blocking:1},{digging:.25},{casting:true,remaining:.3},{quiet:true}]){
  for(const width of [560,1280]){
    const a=record(api,state,width),b=record(api,state,width);
    // A fixed deterministic texture, independent of game clock or renderer.
    assert(JSON.stringify(a)===JSON.stringify(b),'Material draw is deterministic');count++;
    const wear=a.filter(c=>c[0]==='fill'&&['#d9e5e315','#101e2b30'].includes(c[1]));
    assert(wear.length===24,'Readable broad forged-metal marks');count++;
    const clip=a.map(c=>c[0]).lastIndexOf('clip'); // Hammer face, after sleeve clips.
    const end=a.findIndex((c,i)=>i>clip&&c[0]==='restore');
    assert(clip>=0&&end>clip,'Face clip retained');count++;
    assert(a.slice(clip+1,end).filter(c=>c[0]==='fill').length===24,'Wear confined to head face');count++;
    assert(a.slice(clip+1,end).filter(c=>c[0]==='stroke').length===80,'Limit fine-scratch drawing cost');count++;
  }
}
console.log(count+' material draw assertions passed');
