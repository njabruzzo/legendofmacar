'use strict';
const assert=require('node:assert/strict');
require('./SkinSpider');
require('./Creatures');
const {draw}=MacarCreatures;
const spider=MacarSkins.Spider;
const duration=spider.clips.Death[2];
const queen={key:'spiderQueen',size:3.4,x:0,y:0};
const body={...queen,fallenAt:0};
const pose=(actor,u,quiet=false)=>draw(actor,.045,u*duration,quiet,0,2);

// The original eye material is index 1 in the packed Spider triangles.
// Each side of the Queen adds 20 hook triangles, then two pairs of
// four-triangle outer sockets and four-triangle inner lenses.
const faces=Buffer.from(spider.faces,'base64');
const original=[];
for(let i=0;i<faces.length;i+=8)if(faces.readUInt16LE(i+6)===1)original.push(i/8);
const start=faces.length/8;
const perSide=(pose(queen,0).data.length/24-start)/2;
const groups=[original];
for(const side of [start,start+perSide]){
  for(const lens of [side+24,side+32])groups.push([lens,lens+1,lens+2,lens+3]);
}
function eyes({data}){
  return groups.map(group=>group.flatMap(tri=>{
    const rgb=[];
    for(let i=tri*24+5;i<(tri+1)*24;i+=8)rgb.push(...data.subarray(i,i+3));
    return rgb;
  }));
}
const living=eyes(pose(queen,0));
const first=eyes(pose(body,0));
const middle=eyes(pose(body,.5));
const settled=pose(body,1);
assert(settled.settled);
const dark=eyes(settled);
assert.deepEqual(first,living,'Death begins with the living eye colours');
assert.deepEqual(eyes(pose({...body},0,true)),dark,'Reduced motion settles immediately');
assert.deepEqual(eyes(pose({...body},2)),dark,'Restored remains stay dark');
assert.deepEqual(eyes(pose({...queen},0)),living,'Shared skin keeps its living colours');
for(const [i,group] of living.entries()){
  const bright=Math.max(...group),mid=Math.max(...middle[i]),end=Math.max(...dark[i]);
  assert(bright>2,'Living eyes retain bright highlights');
  assert(bright>mid&&mid>end,'Each eye group fades through the fall');
  assert(end<.5,'Settled eyes lose their glow');
}

// Inspect each original lens separately. Count shared vertices once so
// triangle density cannot exaggerate the area of a catchlight.
const xyz=Buffer.from(spider.xyz,'base64');
const lenses=[new Map(),new Map(),new Map(),new Map()];
const {data}=pose({...queen},0);
for(const tri of original)for(let corner=0;corner<3;corner++){
  const id=faces.readUInt16LE(tri*8+corner*2);
  const x=xyz.readFloatLE(id*12)*51,depth=-xyz.readFloatLE(id*12+4)*51;
  const inner=Math.abs(x)<.157;
  const front=(depth-(inner ? .258:.224))/(inner ? .074:.043);
  const dx=x-Math.sign(x)*(inner ? .082:.202);
  const offset=tri*24+corner*8+5;
  const [r,g,b]=data.subarray(offset,offset+3);
  lenses[(x<0?0:2)+(inner?0:1)].set(id,{front,dx,r,g,b});
}
const glintSides=new Set();
for(const lens of lenses){
  const vertices=[...lens.values()],face=vertices.filter(p=>p.front>.32);
  // Pre-lighting RGB can exceed one. Preserve a small bright glint,
  // but leave room for the torch to light the amber around it.
  const amber=face.filter(p=>p.r>.25&&p.r>p.g&&p.g>p.b);
  assert(new Set(amber.map(p=>Math.round(p.g*10))).size>=8,'Graded amber iris');
  assert(face.filter(p=>p.g>=1).length<face.length/3,'Limit excess green');
  const glints=face.filter(p=>p.r>2&&p.g>1&&p.b>1);
  assert.equal(glints.length,1,'One bright catchlight per lens');
  glintSides.add(Math.sign(glints[0].dx));
  const dark=p=>Math.max(p.r,p.g,p.b)<.15;
  assert(face.some(p=>p.front>.9&&dark(p)),'Dark central pupil');
  const rim=vertices.filter(p=>Math.abs(p.front)<.15);
  assert(rim.length&&rim.every(dark),'Dark lens rim');
}
assert(glintSides.size===1&&!glintSides.has(0),'All lenses reflect the same light source');
assert.deepEqual(eyes(pose({...queen},0,true)),living,'Reduced motion keeps living iris shading');
