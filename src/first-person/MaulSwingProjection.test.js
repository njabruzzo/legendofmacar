'use strict';
const assert=require('node:assert/strict');
const {pose,point,swingProjection,draw}=require('./Maul');
const corners=[[-113,-420],[-81,-455],[109,-455],[127,-432],[127,-375],[-101,-356]];
let moved=0,headDrop=0;
for(const rite of [0,.5,1])for(const walk of [-1,1])for(const sway of [-1,1])for(let ms=0;ms<=570;ms+=5){
  const p=pose({rite,remaining:ms/1000,walk,sway,time:ms/17});
  const {scale,x,y}=swingProjection(p);
  const map=h=>({x:h.x*scale+x,y:h.y*scale+y});
  assert(scale>=.85&&scale<=1);
  if(scale<1)moved++;
  headDrop+=map(p.head).y-p.head.y;
  for(const h of p.grips)assert(map(h).y<=676+1e-9);
  const [a,b]=p.grips.map(map);
  assert(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-115*scale)<1e-8);
  for(const [u,v] of corners){
    const q=map(point(p,u,v));
    assert(q.x>=258&&q.x<=1278,'Projected hammer cropped in portrait');
  }
}
assert(moved>1300&&headDrop>60000);
for(const quiet of [true,false])for(const rite of [0,1])for(let i=0;i<=100;i++){
  const params=[{}, {blocking:i/100}, {digging:.42*i/100}, {casting:true,remaining:.74*i/100}];
  if(quiet)params.push({remaining:.57*i/100});
  for(const param of params)assert.deepEqual(swingProjection(pose({...param,quiet,rite})),{scale:1,x:0,y:0});
}
// Check the actual draw applies the same common matrix before either arm.
const ops=[];
const noop=()=>{};
const gradient={addColorStop:noop};
const ctx=new Proxy({save:noop,restore:noop,clearRect:noop,scale:(...a)=>ops.push(['scale',...a]),
  translate:(...a)=>ops.push(['translate',...a]),createLinearGradient:()=>gradient},
  {get:(o,k)=>k in o?o[k]:k==='canvas'||k==='isContextLost'?undefined:noop});
const p=pose({remaining:.37}),q=swingProjection(p);
draw({width:1280,height:960,getContext:()=>ctx},p);
assert.deepEqual(ops.slice(0,3),[['scale',1,1],['translate',q.x,q.y],['scale',q.scale,q.scale]]);
console.log('1380 projected swing poses; grip spacing, crop bounds, unchanged non-swing and reduced motion, and common draw transform passed');
