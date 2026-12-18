'use strict';
const assert=require('node:assert/strict');
require('./Figures');
const {catalog,sculpt,draw,contact}=globalThis.MacarFigures;
const sections={goblin:[44,94,95],orc:[76,352,105],duergar:[94.5,357,134]};
for(const [art,[x,y,d]] of Object.entries(sections)){
  const [, ,root,top,sole]=catalog[art],scale=1/(sole-top);
  const expected=[(x-root)*scale,d*scale,(sole-y)*scale];
  for(const low of [false,true]){
    const mesh=sculpt(art,low);
    assert.deepEqual(mesh.contact,expected,art+' blade section');
    // The authored point lies on an actual weapon vertex, not mid-air.
    assert(mesh.bones.some((bone,i)=>bone===2&&expected.every((v,j)=>Math.abs(v-mesh.vertices[i*6+j])<1e-6)),art+' blade surface');
    for(const yaw of [0,.8,2.7,-.85]){
      for(const quiet of [false,true]){
        const a={art,x:2,y:3,size:1.8,recovery:.46};
        draw(a,.5,2,quiet,yaw,low);
        const hit=contact(a);
        assert(hit&&Object.values(hit).every(Number.isFinite),art+' finite strike anchor');
        a.x+=1.25;a.y-=.5;
        draw(a,.5,2,quiet,yaw,low);
        const moved=contact(a);
        assert(Math.abs(moved.x-hit.x-1.25)<1e-6&&Math.abs(moved.y-hit.y+.5)<1e-6&&Math.abs(moved.z-hit.z)<1e-6,art+' world-space contact');
        a.recovery=0;draw(a,.5,3,quiet,yaw,low);
        assert.equal(contact(a),undefined,art+' no stale strike anchor');
      }
    }
  }
}
console.log('Common melee blade anchors follow real tool geometry at both detail levels and through actor transforms');
