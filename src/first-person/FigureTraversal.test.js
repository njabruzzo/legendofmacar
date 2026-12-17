'use strict';
const assert=require('node:assert/strict');
require('./Figures');
const {catalog,draw}=globalThis.MacarFigures;
for(const art of Object.keys(catalog))for(const low of [false,true]){
  const first={art,x:1,y:2,size:1.54,spirit:true,walking:true,travelled:.35};
  const second={...first,x:4,y:5,walking:false,wind:.22,duration:.6,attack:'Sweep'};
  const capture=actor=>draw(actor,.3,1.6,false,.6,low).map(batch=>batch.data.slice());
  const before=capture(first);
  assert.notDeepEqual(capture(second),before);
  assert.deepEqual(capture(first),before,art+' shared model must preserve each actor pose');
}
console.log('Articulated joint traversal stays deterministic across actors and mesh densities.');
