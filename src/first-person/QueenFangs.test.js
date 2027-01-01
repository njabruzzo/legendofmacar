'use strict';
const assert=require('node:assert/strict');
require('./SkinSpider');
require('./Creatures');
const {draw}=MacarCreatures;
const spider=MacarSkins.Spider;
const start=Buffer.from(spider.faces,'base64').length/8;
const queen={key:'spiderQueen',x:0,y:-2,size:3.4};
const pose=(yaw,actor=queen,time=0,quiet=false)=>draw({...actor},.045,time,quiet,yaw,2);

// Each side adds 51 faces. The outer hook bevel spans two triangles
// and a tip. The two crest plates share the rest of the blade's tint.
const bevel=[7,8,9],crest=[40,46];
// The first quad faces inward. Its neighbours are the copper stripe,
// the dark underside and the ivory blade. Remove directional shading
// before comparing their pigments across opposite viewing angles.
const inner=[0,1],copper=[5,6],dark=[10,11,15,16,42,44,48,50],blade=[2,3,4,12,13,14,17,18,19];
let innerPigment;
let shadows=0;
for(const yaw of [0,Math.PI]){
  const {data}=pose(yaw);
  for(const side of [start,start+51]){
    const tones=[];
    for(const face of [...bevel,...crest,...inner,...copper,...dark,...blade]){
      const i=(side+face)*24;
      const [x,y,z]=data.subarray(i,i+3);
      const edge=j=>[data[j]-x,data[j+1]-y,data[j+2]-z];
      const [a,b,c]=edge(i+8),[d,e,f]=edge(i+16);
      const nx=b*f-c*e,ny=c*d-a*f,nz=a*e-b*d;
      const diffuse=1.07+.63*(.77*nz+.35*ny-.51*nx)/Math.hypot(nx,ny,nz);
      if(inner.includes(face)){
        for(let j=i+5;j<i+24;j+=8){
          const rgb=Array.from(data.subarray(j,j+3),v=>v/diffuse);
          const [r,g,b]=rgb,light=.28*r+.60*g+.12*b;
          assert(light>.08&&light<.30,'Inner root separates from dark chitin without outshining copper');
          assert(r>b&&b>g,'Plum inner socket');
          innerPigment??=rgb;
          assert(rgb.every((v,k)=>Math.abs(v-innerPigment[k])<1e-5),'Both inner roots follow the same diffuse lighting');
        }
        continue;
      }
      const hook=bevel.includes(face);
      const pigment=dark.includes(face)?[.047,.016,.053]:copper.includes(face)?[.94,.26,.08]:
        hook?[2.59,2.28,1.76]:[1.63,1.24,.73];
      const shade=data[i+5]/pigment[0];
      if(!hook||diffuse<=.65){
        assert(Math.abs(shade-diffuse)<1e-5,'Keep crest, copper, underside and blade lighting');
        if(hook)shadows++;
      }
      for(let j=i+5;j<i+24;j+=8)for(let k=0;k<3;k++)
        assert(Math.abs(data[j+k]-pigment[k]*shade)<1e-5,'Keep the original pigment');
      if(hook){
        assert(shade<=.9,'Leave room for torch lighting on the bevel');
        tones.push(shade);
      }
    }
    assert(tones[2]>tones[0]+.002&&tones[2]>tones[1]+.002,'Tip stays brighter than both flank triangles');
  }
}
assert(shadows>0,'Exercise the shadow side');
const body={...queen,fallenAt:0};
const fallen=pose(0,body,spider.clips.Death[2]),quiet=pose(0,body,0,true);
assert(quiet.settled&&fallen.settled);
assert.deepEqual(quiet.data.subarray(start*24),fallen.data.subarray(start*24),'Reduced motion settles on the same painted hooks and crest');
