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
