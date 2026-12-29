'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('./Stonework'),'utf8');
const world={gap:1.72,offset(p,d,u,v){
  const x=[0,1,0,-1][d],y=[-1,0,1,0][d];
  return {x:p.x-y*u+x*v,y:p.y+x*u+y*v};
}};
function render(scene,n,defer){
  const root={MacarWorld:world};
  vm.runInNewContext(source,root);
  const area={x:0,y:0,z:0,size:5,roof:4.5,scene,seed:1,ix:1,
    props:[],posts:[],anchor:{d:0},exits:[-1,-1,-1,-1],boss:false};
  const arrival={...area,x:-20,scene:'lift',ix:0};
  const result=root.MacarStone.build({world:{areas:[arrival,area]},s:{n},rooms:[{id:'arrival'},{id:'room'}]},defer);
  const batches=defer?result.visible():result.batches;
  const cloth=[];
  for(const b of batches)if(b.key==='cloth')for(let i=0;i<b.data.length;i+=8){
    if(Math.abs(b.data[i])<6)cloth.push(Array.from(b.data.slice(i,i+8)));
  }
  return cloth;
}
for(const defer of [false,true]){
  const target=render('crystal',7,defer),other=render('crystal',8,defer);
  const ordinary=render('hold',7,defer),ordinaryOther=render('hold',8,defer);
  assert(target.length>0,'wall cloth exists');
  assert.equal(target.length,other.length);
  assert.deepEqual(ordinary,ordinaryOther,'unrelated hall weave unchanged');
  for(let i=0;i<target.length;i++){
    const v=target[i],o=other[i];
    assert(v.every(Number.isFinite));
    assert.deepEqual(v.slice(0,5),o.slice(0,5),'geometry and UVs unchanged');
    // The same lamps multiply both palettes. Compare relative tint rather
    // than absolute RGB, which also contains the baked lighting.
    for(const [j,tone] of [[5,.65],[6,.82],[7,.97]]){
      assert(Math.abs(v[j]/o[j]-tone/.87)<1e-5,'cool weave relative to neutral crystal cloth');
    }
  }
}
console.log('Crystal hall cloth: eager and deferred meshes verified');
