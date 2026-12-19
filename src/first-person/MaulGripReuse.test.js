'use strict';
const assert=require('node:assert/strict');
const Maul=require('./Maul.js');

const idle=Maul.gripAnatomy(Maul.pose(),0);
const pads=idle.fingers;
assert.ok(Object.isFrozen(pads));
assert.equal(pads.length,4);
for(const pad of pads){
  assert.ok(Object.isFrozen(pad));
  assert.equal(pad.length,8);
  for(const vertex of pad)assert.ok(Object.isFrozen(vertex));
}
assert.throws(()=>{pads[0][0][0]=0;},TypeError);

let checks=0;
for(const quiet of [false,true])for(const blocking of [0,.5,1]){
  for(let frame=0;frame<=35;frame++){
    const rig=Maul.pose({quiet,blocking,remaining:Math.max(0,Maul.timing.duration-frame/60)});
    for(const index of [0,1]){
      const projection=Maul.forearm(rig.grips[index],index===0);
      const grip=Maul.gripAnatomy(rig,index,projection);
      assert.equal(grip.fingers,pads,'all grips reuse the immutable pad outlines');
      assert.deepEqual(grip,Maul.gripAnatomy(rig,index),'sharing the projected arm must preserve the grip');
      checks++;
    }
  }
}
assert.notDeepEqual(Maul.gripAnatomy(Maul.pose({blocking:1}),0).heel,idle.heel);
console.log('Maul grip reuse: '+checks+' grips passed');
