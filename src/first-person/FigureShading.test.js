'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('./Figures'),'utf8');

// Count writes to the actor's existing stream without changing its typed
// array storage. The returned front and rear views still see each write.
const state=new WeakMap(),root={};
new Function('WeakMap','globalThis',source)(class{constructor(){return state;}},root);
const {draw}=root.MacarFigures;
const actor={art:'pordoom',x:1,y:2,size:1.54,spirit:true,walking:true};
const frame=(m,t,low)=>draw(m,.3,t,false,.35,low).map(batch=>batch.data);
frame(actor,0,true);
const buffer=state.get(actor);
let writes=0;
buffer.stream=new Proxy(buffer.stream,{
  set(target,key,value){writes++;target[key]=value;return true;}
});
actor.travelled=.47;
const moved=frame(actor,.2,true);
assert.equal(writes,3*(moved[0].length+moved[1].length)/8,'Only positions change on a plain walking frame');
assert.deepEqual(moved,frame({...actor},.2,true));

for(const low of [true,false,true]){
  for(const [spirit,flash] of [[true,.16],[true,.16],[false,.16],[false,0],[true,0]]){
    Object.assign(actor,{spirit,flash,travelled:actor.travelled+.09});
    assert.deepEqual(frame(actor,.6,low),frame({...actor},.6,low),
      'A reused stream must match fresh UV and tint data across density, hit and spirit changes');
  }
}
console.log('Figure stream avoids unchanged shading writes and preserves tint transitions');
