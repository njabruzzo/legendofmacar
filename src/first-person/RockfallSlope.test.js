'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
globalThis.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');

for(const deferred of [false,true])test('Deep Seam rockfall breaks up level courses without opening the south wall, deferred='+deferred,()=>{
  const g=fresh(),a=g.world.areas[0],wall=a.y+a.size;
  const scene=MacarStone.build(g,deferred);
  const batches=deferred?scene.visible(new Set([0])):scene.batches;
  const {data:v}=batches.find(o=>o.ix===0&&o.other==null&&o.key==='basalt');
  const plane=[],shallow=[];
  const [,xyz,faces]=MacarModels.Rock4,size=faces.length/4*3;
  for(let i=0;i<v.length;i+=24){
    const tri=[i,i+8,i+16].map(j=>[v[j]-a.x,v[j+2]-a.z,v[j+1]-wall]);
    if(tri.every(([x,z,d])=>Math.abs(d)<1e-5))plane.push(tri);
    else if(tri.every(([x,z,d])=>Math.abs(x)<2&&Math.abs(d)<.15))shallow.push(...tri);
    if(shallow.length===15*size)break;
  }
  // A ray normal to the backing plane meets a triangle if all three
  // projected edge tests have the same sign. Include shared borders.
  function closed(x,z){
    return plane.some(tri=>{
      const sides=tri.map(([u,h],i)=>{
        const [s,t]=tri[(i+1)%3];
        return (s-u)*(z-h)-(t-h)*(x-u);
      });
      return sides.every(d=>d>=-1e-6)||sides.every(d=>d<=1e-6);
    });
  }
  for(let i=-13;i<=13;i++)for(let j=0;j<=37;j++)assert.ok(closed(i/10,j/10),'Gap in the backing stone');
  const base=faces.filter((p,i)=>i%4!==3).map((p,i)=>xyz[p*3+2]<.03*4096?i:-1).filter(i=>i>=0);
  assert.equal(shallow.length,15*size);
  let rising=0,falling=0;
  for(let i=0;i<15;i++){
    const feet=base.map(j=>shallow[i*size+j]).sort((p,q)=>p[0]-q[0]);
    const rise=feet.at(-1)[1]-feet[0][1];
    if(rise>.08)rising++;
    if(rise<-.08)falling++;
  }
  assert.ok(rising>=4&&falling>=4,'Boulders lean in both directions');
});
