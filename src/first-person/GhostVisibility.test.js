'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=source.indexOf('    function spirit(a,actor,floor,progress=1){');
const end=source.indexOf('    for(const ghost of g.revivals',start);
const blendStart=source.indexOf('  function spiritBlend(progress){');
const blendEnd=source.indexOf('\n  }',blendStart)+4;
assert(start>=0&&end>start&&blendStart>=0&&blendEnd>blendStart);
const g={s:{combat:false},scout:null},p={x:0,y:0};
let opacity,layerOpacity;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const spirit=new Function('g','p','clamp','dist','cs','sn','ahead','companionOpacity','spiritHeight','t','quiet','batches','billboard','card','soul','miniature','figures','lamps','light','pose',
  source.slice(blendStart,blendEnd)+'\n'+source.slice(start,end)+'\nreturn spirit;')(
  g,p,clamp,(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),1,0,()=>2,()=>.4,()=>0,0,false,
  ()=>({quad:()=>{},finish:()=>[{}]}),()=>{},()=>{},()=>{},(a,z,yaw,o)=>{opacity=o;return true;},
  {push:part=>{layerOpacity=part.opacity;}},[],()=>{},()=>{});
function sample(distance,combat,progress=1){
  g.s.combat=combat;opacity=0;layerOpacity=undefined;
  const actor={x:distance,y:0,size:1,art:'pordoom',yaw:0};
  spirit(actor,actor,0,progress);
  if(opacity>0&&opacity<1)assert.equal(layerOpacity,opacity,'Aura and body fade together');
  return opacity;
}
const smooth=t=>t*t*(3-2*t);
let count=0,previous=0;
for(let i=0;i<=180;i++){
  const d=i/100,actual=sample(d,false);
  assert(actual>=previous-1e-12,'Monotonic exploration opacity');count++;
  const combat=sample(d,true);
  assert(Math.abs(combat-.4*smooth(clamp((d-.92)/.8,0,1)))<1e-12,'Combat clearance unchanged');count++;
  if(d<=.92){assert.equal(actual,0,'Near-camera cutoff preserved');count++;}
  if(d>=1.40){assert.equal(actual,1,'Readable ghost at interaction distance');count++;}
  assert(Math.abs(sample(d,false,1-1e-6)-actual)<1e-9,'Awakening-to-party handoff continuous');count++;
  previous=actual;
}
assert(sample(1.2,false)>.6,'Close ghost stays visibly readable');count++;
assert(sample(1.2,true)<.15,'Close combat ghost stays unobtrusive');count++;
console.log(count+' spectral visibility assertions passed');
