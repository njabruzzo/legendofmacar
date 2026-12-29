'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('./Stonework'),'utf8');
const world={gap:1.72,offset(p,d,u,v){
  const x=[0,1,0,-1][d],y=[-1,0,1,0][d];
  return {x:p.x-y*u+x*v,y:p.y+x*u+y*v};
}};
function render(scene,n,boss,defer){
  const root={MacarWorld:world};
  vm.runInNewContext(source,root);
  const area={x:0,y:0,z:0,size:5,roof:4.5,scene,seed:1,ix:1,
    props:[],posts:[],anchor:{d:0},exits:[-1,-1,-1,-1],boss};
  const arrival={...area,x:-20,scene:'lift',ix:0,boss:false};
  const result=root.MacarStone.build({world:{areas:[arrival,area]},s:{n},rooms:[{id:'arrival'},{id:'room'}]},defer);
  const batches=defer?result.visible():result.batches;
  const wall=[],lift=[];
  for(const b of batches)if(b.key==='cloth')for(let i=0;i<b.data.length;i+=8){
    if(Math.abs(b.data[i])<6&&b.data[i+2]>1.48)wall.push(Array.from(b.data.slice(i,i+8)));
    if(b.data[i]<-14)lift.push(Array.from(b.data.slice(i,i+8)));
  }
  return {wall,lift,lights:JSON.stringify(result.lights)};
}
for(const n of [2,10])for(const defer of [false,true]){
  const boss=render('throne',n,true,defer),ordinary=render('throne',n,false,defer);
  assert(boss.wall.length>0,'wall cloth exists');
  assert.equal(boss.wall.length,ordinary.wall.length);
  assert.deepEqual(boss.lift,ordinary.lift,'lift heraldry unchanged');
  assert.equal(boss.lights,ordinary.lights,'lamps unchanged');
  for(let i=0;i<boss.wall.length;i++){
    const v=boss.wall[i],o=ordinary.wall[i];
    assert(v.every(Number.isFinite),'finite wall mesh');
    assert.deepEqual(v.slice(0,5),o.slice(0,5),'geometry and UVs unchanged');
    for(const [j,expected] of [[5,.72/1.55],[6,.87/.4],[7,1.06/.48]])
      assert(Math.abs(v[j]/o[j]-expected)<1e-5,'cold boss weave against ordinary throne');
  }
  for(const scene of ['chapel','palace','crystal']){
    assert.deepEqual(render(scene,n,true,defer).wall,render(scene,n,false,defer).wall,
      'other scenes do not change wall cloth with boss flag');
  }
}
console.log('Throne boss wall weave: eager and deferred meshes verified');
