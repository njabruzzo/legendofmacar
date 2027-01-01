'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
globalThis.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');

for(const deferred of [false,true])test('Both broken lintels carry lengthwise oak at two metres per repeat, deferred='+deferred,()=>{
  const g=fresh(),a=g.world.areas[0],scene=MacarStone.build(g,deferred);
  const batches=deferred?scene.visible(new Set([0])):scene.batches;
  const {data:v}=batches.find(o=>o.ix===0&&o.other==null&&o.key==='oak');
  const close=(x,y)=>Math.abs(x-y)<1e-5;
  for(const [depth,dx,dz] of [[.16,1.77,-.60],[.15,-1.38,-.26]]){
    const plane=a.y+a.size-depth,len=Math.hypot(dx,dz),points=[];
    // The lighter end cuts share vertices with the front but lie on other planes.
    for(let i=0;i<v.length;i+=24){
      const triangle=[i,i+8,i+16];
      if(triangle.every(j=>close(v[j+1],plane)))points.push(...triangle);
    }
    assert.ok(points.length>=6,'Missing lintel face at depth '+depth);
    // Project every edge onto the post-to-break axis and its perpendicular.
    for(const i of points)for(const j of points){
      const x=v[j]-v[i],z=v[j+2]-v[i+2];
      assert.ok(close(v[j+4]-v[i+4],(x*dx+z*dz)/(2*len)),'V follows the grain');
      assert.ok(close(v[j+3]-v[i+3],(z*dx-x*dz)/(2*len)),'U has the same scale across the timber');
    }
  }
});
