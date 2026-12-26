'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./SkinSpider');
require('./Creatures');

const {clips,faces}=MacarSkins.Spider;
const packed=Buffer.from(faces,'base64');
const eyes=[];
for(let i=0;i<packed.length;i+=8){
  if(packed.readUInt16LE(i+6)===1)eyes.push(i/8);
}
function colours(actor,progress,quiet=false){
  const {data}=MacarCreatures.draw(actor,0,progress*clips.Death[2],quiet,0,2);
  return eyes.flatMap(face=>{
    const rgb=[];
    for(let i=face*24+5;i<(face+1)*24;i+=8)rgb.push(...data.subarray(i,i+3));
    return rgb;
  });
}

for(const key of ['spider','spiderHuge','spiderGiant','phasespider','spiderLord']){
  test(key+' eyes fade during death and stay dim on restored remains',()=>{
    const live={key,x:0,y:0,size:1.1};
    const body={...live,fallenAt:0};
    const bright=colours(live,0);
    assert.deepEqual(colours(body,0),bright);
    const mid=colours(body,.5);
    const dark=colours(body,1);
    assert.deepEqual(colours({...body},0,true),dark);
    assert.deepEqual(colours({...body},2),dark);
    assert.deepEqual(colours({...live},0),bright);
    assert(Math.max(...bright)>2);
    assert(Math.max(...bright)>Math.max(...mid));
    assert(Math.max(...mid)>Math.max(...dark));
    assert(Math.max(...dark)<.5);
    // A faint reflection retains the brood’s original colour.
    const ratio=dark[0]/bright[0];
    assert(ratio>0);
    assert(dark.every((channel,i)=>Math.abs(channel-bright[i]*ratio)<1e-6));
  });
}
