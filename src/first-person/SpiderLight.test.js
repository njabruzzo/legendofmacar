'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('./SkinSpider');
require('./Creatures');
const {draw}=MacarCreatures;
const spider={key:'spider',x:1,y:2,size:1.1};
const pose=(m,distance,viewYaw=0,quiet=false)=>draw(m,0,.25,quiet,.38,distance,viewYaw);

test('Distance lights the Large Spider’s body without moving vertices or tinting eyes',()=>{
  const faces=Buffer.from(MacarSkins.Spider.faces,'base64');
  for(const state of [{},{wind:.2,duration:.52,attack:'Pounce'}]){
    const m={...spider,...state};
    const base=pose(m,Infinity).data.slice(),muzzle={...m.muzzle};
    assert.deepEqual(pose(m,2).data,base);
    const far=pose(m,10).data;
    assert.deepEqual(m.muzzle,muzzle);
    assert.equal(far.length,base.length);
    assert.ok(far.every(Number.isFinite));
    let eyes=0,red=0,blue=0;
    for(let i=0;i<far.length;i+=24){
      // Three XYZ/UV/RGB vertices per triangle. Every fourth face index is the material.
      const eye=faces.readUInt16LE(i/3+6)===1;
      if(eye)eyes++;
      for(let j=i;j<i+24;j+=8){
        for(let k=0;k<(eye?8:5);k++)assert.equal(far[j+k],base[j+k]);
        red+=far[j+5]-base[j+5];
        blue+=far[j+7]-base[j+7];
      }
    }
    assert.ok(eyes>0);
    assert.ok(blue>0&&blue>red,'Cool light on the distant body');
  }
});

test('Reduced motion refreshes spider lighting as the camera turns or approaches',()=>{
  const m={...spider};
  const sample=(distance,view)=>pose(m,distance,view,true).data.slice();
  const near=sample(2,0),far=sample(10,0),side=sample(10,Math.PI/2);
  assert.ok(far.some((v,i)=>v!==near[i]));
  assert.ok(side.some((v,i)=>v!==far[i]));
  assert.deepEqual(side,pose({...spider},10,Math.PI/2,true).data);
  assert.deepEqual(sample(2,0),near);
  assert.deepEqual(sample(10,0),far);
});

test('The cool tint builds with distance and fades during a hit',()=>{
  function gain(distance,flash=0){
    const m={...spider,flash};
    const base=pose(m,Infinity,0,true).data.slice();
    const lit=pose(m,distance,0,true).data;
    let total=0;
    for(let i=7;i<lit.length;i+=8)total+=lit[i]-base[i];
    return total;
  }
  assert.equal(gain(3),0);
  assert.equal(gain(NaN),0);
  const neutral=pose({...spider},Infinity).data;
  for(const yaw of [NaN,Infinity,-Infinity]){
    assert.ok(pose({...spider},10,yaw).data.every((v,i)=>v===neutral[i]));
  }
  const middle=gain(6),far=gain(10),flashing=gain(10,.16);
  assert.ok(middle>0&&middle<far);
  assert.ok(flashing>0&&flashing<far);
  assert.equal(gain(16),far);
});

test('Full hit flash, falling and settled spiders, the Queen and other broods retain their lighting',()=>{
  for(const state of [{flash:.32},{fallenAt:.2},{fallenAt:-5},
    {key:'spiderQueen',size:3.4},{key:'spiderGiant'},{key:'spiderHuge'},{key:'phasespider'},{key:'spiderLord'}]){
    const m={...spider,...state};
    // Compare outside the Queen’s close-range brace.
    assert.deepEqual(pose({...m},10,1).data,pose({...m},Infinity).data);
  }
});

test('Reduced motion reuses the mesh while effective lighting stays constant',()=>{
  const m={...spider};
  const revision=(distance,view)=>pose(m,distance,view,true).revision;
  const near=revision(1,0);
  assert.equal(revision(2,1),near);
  const far=revision(10,1);
  assert.ok(far>near);
  assert.equal(revision(14,1),far);
  assert.ok(revision(14,2)>far);
  m.flash=.32;
  assert.equal(revision(10,1),revision(6,2));
});
