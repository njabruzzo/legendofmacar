'use strict';
const assert=require('node:assert/strict');
require('./Figures');
const {catalog,draw}=globalThis.MacarFigures;
for(const art of Object.keys(catalog)){
  for(const low of [false,true]){
    const actor={art,x:1,y:2,size:1.8,fallenAt:0};
    const render=(z,t,yaw=0)=>draw(actor,z,t,false,yaw,low);
    const [front,rear]=render(.5,2);
    assert(front.settled&&rear.settled);
    const corpse=front.data.slice();
    assert.deepEqual(render(.5,3)[0].data,corpse);
    actor.x+=2;
    const relocated=render(.5,3)[0].data;
    for(let i=0;i<relocated.length;i+=8)
      assert(Math.abs(relocated[i]-corpse[i]-2)<.00001,art+' relocated corpse');
    assert.notDeepEqual(render(1,3,.8)[0].data,corpse);
    actor.risingAt=4;actor.riseDuration=1.4;actor.spirit=true;
    const rising=render(1,4,.8)[0].data.slice();
    assert(!front.settled&&!rear.settled,art+' revival invalidates settled mesh');
    assert.notDeepEqual(render(1,5.4,.8)[0].data,rising);
    delete actor.fallenAt;delete actor.risingAt;
    assert(!render(1,6,.8)[0].settled);
  }
}
console.log('Settled corpse cache respects relocation and revival in both detail levels.');
