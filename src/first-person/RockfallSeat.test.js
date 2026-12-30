'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
globalThis.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');

for(const deferred of [false,true])test('Deep Seam boulders cover the exposed shelf above the brace, deferred='+deferred,()=>{
  const g=fresh(),a=g.world.areas[0],wall=a.y+a.size;
  const scene=MacarStone.build(g,deferred);
  const batches=deferred?scene.visible(new Set([0])):scene.batches;
  const {data:v}=batches.find(o=>o.ix===0&&o.other==null&&o.key==='basalt');
  // From the approach, project the rock faces onto the backing stone.
  // Interpolate reciprocal depth to reject faces hidden behind that plane.
  const faces=[],eyeX=a.x-.315,eyeZ=a.z+1.46,reach=1.45;
  for(let i=0;i<v.length;i+=24){
    const tri=[i,i+8,i+16];
    if(!tri.every(j=>Math.abs(v[j]-a.x)<2&&Math.abs(v[j+1]-wall)<.15))continue;
    if(!tri.some(j=>v[j+1]<wall-1e-5))continue;
    const [[x,z,d],[u,h,e],[s,t,f]]=tri.map(j=>{
      const k=reach/(v[j+1]-wall+reach);
      return [eyeX+(v[j]-eyeX)*k,eyeZ+(v[j+2]-eyeZ)*k,k];
    });
    const det=(u-x)*(t-z)-(s-x)*(h-z);
    if(Math.abs(det)<1e-8)continue;
    faces.push((X,Z)=>{
      const p=((X-x)*(t-z)-(Z-z)*(s-x))/det;
      const q=((Z-z)*(u-x)-(X-x)*(h-z))/det;
      return p>=0&&q>=0&&p+q<=1&&d+p*(e-d)+q*(f-d)>1+1e-5;
    });
  }
  for(let i=0;i<=6;i++)for(let j=0;j<=5;j++){
    const x=a.x-.38+.02*i,z=a.z+1.89+.02*j;
    assert.ok(faces.some(hit=>hit(x,z)),'Exposed backing at '+x+', '+z);
  }
});
