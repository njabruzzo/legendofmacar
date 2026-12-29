'use strict';
const assert=require('node:assert/strict');
const {source,compileRig}=require('./FighterFixture');
const start=source.indexOf('    const rigged=m=>');
const end=source.indexOf('    for(const m of g.corpses',start);
assert(start>=0&&end>start);
const build=compileRig('style','renderer','p','quad',source.slice(start,end)+';return {rigged,fighter}');

for(const [key,art] of Object.entries({orc:'orc',orcGuard:'guard',orcChief:'warlord',
  goblinBoss:'sergeant',goblinLeader:'sergeant',koboldChief:'chieftain'})){
  for(const soft of [false,true])for(const yaw of [0,.9,-1.9])for(const strike of [1,.64]){
    const caps=[],m={key,art,x:3,y:5,yaw,size:1.6,attack:'Slam'};
    const {rigged,fighter}=build('Prototype',{soft},{x:3,y:3},(material,a,b,c,d,tone)=>{
      // The iron blade emits alternating hand and tip cap centers.
      if(material==='iron'&&a===d&&tone.join(',')==='1.5,1.4,1.2')caps.push(a);
    });
    assert.ok(rigged(m),key);
    const contact=fighter(m,.018,0,0,strike);
    assert.equal(caps.length,soft?12:16,key);
    if(key.startsWith('orc')){
      assert.equal(contact,undefined,key+' retains its existing fallback');
      continue;
    }
    assert.ok(contact,key+' needs a blade contact');
    const [hand,tip]=caps;
    for(const [i,axis] of ['x','y','z'].entries()){
      const expected=hand[i]+.06*(tip[i]-hand[i]);
      assert.ok(Math.abs(contact[axis]-expected)<1e-10,key+' detached on '+axis);
    }
  }
}
