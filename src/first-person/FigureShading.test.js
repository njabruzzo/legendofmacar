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

 
// A hit or spirit transition changes RGB, never the model's fixed UVs.
for(const low of [true,false]){
  const actor={art:'orc',x:2,y:3,size:1.8,walking:true};
  const render=()=>draw(actor,.2,.8,false,.3,low);
  render();
  const buffer=state.get(actor);
  const written=new Set();
  buffer.stream=new Proxy(buffer.stream,{
    set(target,key,value){written.add(Number(key));target[key]=value;return true;}
  });
  for(const change of [{flash:.16},{flash:.08},{flash:0},{spirit:true},{spirit:false}]){
    Object.assign(actor,change);written.clear();
    const actual=render();
    const count=actual.reduce((n,batch)=>n+batch.data.length/8,0);
    assert.equal(written.size,6*count,'A tint change writes position and RGB only');
    assert([...written].every(i=>i%8!==3&&i%8!==4),'Fixed UVs are not rewritten');
    const fresh=draw({...actor},.2,.8,false,.3,low);
    actual.forEach((batch,i)=>assert.deepEqual(batch.data,fresh[i].data));
  }
}
console.log('Ten hit and spirit transitions preserve all UVs at both detail levels');
