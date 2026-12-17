'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
globalThis.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
const {Expedition,gap,axes}=MacarWorld;
const g=new Expedition(require('../campaign/maps/campaign-levels.json'),null,()=>.6);
for(let i=2;i<=4;i++){g.floor.lever=true;g.travel(i);}
const ids=['moved-wargs-deep','moved-wargs-mid','moved-wargs-east'];
const rooms=g.rooms.filter(r=>ids.includes(r.id));
assert.equal(rooms.length,3);

// Render the same map with ordinary wall hangings as a budget and placement control.
const mesh=MacarStone.build(g);
const plain=MacarStone.build({s:g.s,world:g.world,rooms:g.rooms.map(r=>ids.includes(r.id)?{...r,id:'ordinary'}:r)});
for(const key of ['lights','dressing','shadows'])assert.deepEqual(mesh[key],plain[key]);
const triangles=parts=>parts.reduce((count,b)=>count+b.data.length/24,0);
function vertices(parts,visit){
  for(const {key,data:v} of parts)for(let i=0;i<v.length;i+=8)visit(key,v[i],v[i+1],v[i+2]);
}
for(const {ix,id} of rooms){
  const a=g.world.areas[ix],shell=b=>b.ix===ix&&b.other==null;
  const base=plain.batches.filter(shell),custom=mesh.batches.filter(shell);
  assert(!custom.some(b=>b.key==='cloth'),id+' still has banners');
  assert(custom.length<=base.length&&triangles(custom)<=triangles(base)*1.15,id+' exceeds geometry budget');
  const original=new Set(),flanks=new Set();
  vertices(base,(key,x,y,z)=>original.add([key,x,y,z].join()));
  vertices(custom,(key,x,y,z)=>{
    if(original.has([key,x,y,z].join()))return;
    const dx=x-a.x,dy=y-a.y;
    const d=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);
    const [nx,ny]=axes[d],depth=a.size-(nx*dx+ny*dy),side=nx*dy-ny*dx;
    const opening=a.exits[d]>=0?gap:a.secret?.d===d?1.19:0;
    assert(depth>0&&depth<.27&&Math.abs(side)>opening+.45,id+' must stay inside the wall plinth');
    if(key==='iron')flanks.add(d+':'+Math.sign(side));
  });
  assert.equal(flanks.size,8,id+' needs ironwork on both flanks of each wall');
}
console.log('Three fitted kennels clear all approaches and stay within static geometry budget.');
