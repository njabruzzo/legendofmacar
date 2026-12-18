'use strict';
const assert=require('node:assert/strict');
require('./Figures');
const {catalog,prototypeCatalog,pose}=globalThis.MacarFigures;

// Changing heading or the dominant movement axis must not exchange the
// raised and planted foot without advancing the distance-driven gait phase.
for(const art of [...Object.keys(catalog),...Object.keys(prototypeCatalog)]){
  for(const travelled of [.12,.63,.9,1.2]){
    const actor={art,walking:true,mode:'chase',travelled,moveForward:1,moveSide:0};
    const feet=(quiet=false)=>{
      const joints=pose(actor,0,quiet).joints;
      return [joints[7][5],joints[8][5]];
    };
    const raised=feet().map(value=>value>0);
    assert.equal(raised.filter(Boolean).length,1);
    for(const [moveForward,moveSide] of [[.71,-.70],[.70,-.71],[-.71,.70],[-.70,.71],[-1,0],[0,-1],[0,1]]){
      Object.assign(actor,{moveForward,moveSide});
      assert.deepEqual(feet().map(value=>value>0),raised,art+' support foot stays on gait phase');
      assert.deepEqual(feet(true),[0,0],art+' quiet pose');
    }
    Object.assign(actor,{moveForward:0,moveSide:0});
    assert.deepEqual(feet(),[0,0],art+' stationary legs');
  }
}
console.log('Support foot phase preserved across steering and reduced motion.');
