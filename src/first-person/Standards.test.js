'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
globalThis.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
const g=new MacarWorld.Expedition(require('../campaign/maps/campaign-levels.json'),null,()=>.6);
const size=mesh=>mesh.batches.reduce((n,b)=>n+b.data.length,0);
let checked=0;
for(let n=2;n<=10;n++){
  g.floor.lever=true;g.travel(n);
  const rooms=g.rooms.filter(r=>r.id==='forge'||r.id==='chest');
  // Bake just the target rooms while retaining indexed neighbors for real doorways.
  const areas=g.world.areas.slice();
  areas[Symbol.iterator]=function*(){for(const r of rooms)yield areas[r.ix];};
  const build=plan=>MacarStone.build({s:g.s,world:{areas},rooms:plan});
  const mesh=build(g.rooms);
  const plain=build(g.rooms.map(r=>rooms.includes(r)?{...r,id:'ordinary'}:r));
  const fixed=m=>m.batches.filter(b=>b.key!=='cloth');
  assert.deepEqual(fixed(mesh),fixed(plain));
  assert(size(mesh)<=size(plain),'Floor '+n+' exceeds the room mesh budget');
  for(const {ix,id} of rooms){
    const a=areas[ix],v=mesh.batches.find(b=>b.ix===ix&&b.other==null&&b.key==='cloth').data;
    if(n===8&&id==='chest'){
      // Looking south from the entrance, both banners cross the gold wall trim.
      const trim=mesh.batches.find(b=>b.ix===ix&&b.other==null&&b.key==='gold').data;
      const depth=(data,height)=>{
        const values=[];
        for(let i=0;i<data.length;i+=8){
          if(Math.abs(data[i+2]-a.z-height)<.001)values.push(data[i+1]-a.y);
        }
        return Math.max(...values);
      };
      const cloth=depth(v,a.roof-.89),band=depth(trim,3.18);
      assert(cloth>0&&cloth<band&&band<a.size,'Gold band must sit between cloth and wall');
    }
    const hem=new Map(),left=new Set(),right=new Set();
    for(let i=0;i<v.length;i+=8){
      const h=v[i+2]-a.z,u=v[i+3],t=v[i+4];
      assert((u===0||u===.5||u===1)&&t>=0&&t<=1);
      if(u===.5){
        // Both halves must sample the same positions and UVs along the fold.
        const start=i-i%24;
        const half=v[start+3]+v[start+11]+v[start+19]<1.5?left:right;
        half.add(v.slice(i,i+5).join());
      }
      assert(h>=1.489&&h<=a.roof-.889);
      if(t===1)hem.set(u,h);
    }
    assert.deepEqual(left,right);
    for(const u of [0,1]){
      const drop=hem.get(u)-hem.get(.5);
      assert(id==='forge'?drop>0:drop<0,'Wrong banner cut on floor '+n+' '+id);
    }
    checked++;
  }
}
assert.equal(checked,15);
