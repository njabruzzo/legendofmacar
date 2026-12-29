'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('./Stonework'),'utf8');

// A minimal closed room exercises the real baked mesh, not a screenshot proxy.
const world={gap:1.72,offset(p,d,u,v){
  const x=[0,1,0,-1][d],y=[-1,0,1,0][d];
  return {x:p.x-y*u+x*v,y:p.y+x*u+y*v};
}};
function room(scene,defer,boss=true){
  const root={MacarWorld:world};
  vm.runInNewContext(source,root);
  const area={x:0,y:0,z:0,size:5,roof:4.5,scene,seed:1,ix:0,props:[],posts:[],
    anchor:{d:0},exits:[-1,-1,-1,-1],boss};
  const result=root.MacarStone.build({world:{areas:[area]},s:{n:7},rooms:[{id:'room'}]},defer);
  const batches=defer?result.visible():result.batches;
  function floor(key){
    const out=[];
    for(const b of batches)if(b.key===key){
      for(let i=0;i<b.data.length;i+=8)if(Math.abs(b.data[i+2]-.018)<1e-6)
        out.push(Array.from(b.data.slice(i,i+8)));
    }
    return out;
  }
  return {cloth:floor('cloth'),gold:floor('gold'),lights:JSON.stringify(result.lights)};
}
for(const defer of [false,true]){
  const throne=room('throne',defer),chapel=room('chapel',defer),
    palace=room('palace',defer),forge=room('forge',defer);
  const ordinary=room('throne',defer,false);
  assert.deepEqual(ordinary.cloth,chapel.cloth,'non-boss throne-theme rooms retain warm runners');
  assert(throne.cloth.length>0,'runner geometry');
  assert.equal(throne.cloth.length,chapel.cloth.length);
  assert.deepEqual(throne.gold,chapel.gold,'gold border preserved');
  assert.equal(throne.lights,chapel.lights,'runner does not change lamps');
  assert.deepEqual(forge.cloth,chapel.cloth,'warm boss rooms unchanged');
  for(let i=0;i<throne.cloth.length;i++){
    const t=throne.cloth[i],c=chapel.cloth[i],p=palace.cloth[i];
    assert.deepEqual(t.slice(0,5),c.slice(0,5),'runner geometry and UVs');
    assert(t.every(Number.isFinite),'finite mesh');
    assert(t[7]/t[5]>2*c[7]/c[5],'cold throne cloth distinct from warm chapel');
    assert(p[5]>t[5],'palace retains red-violet cloth');
  }
}
console.log('Cold throne runner: eager and deferred baked mesh verified');
