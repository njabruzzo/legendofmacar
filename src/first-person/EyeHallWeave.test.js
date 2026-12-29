'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require.resolve('./Stonework'),'utf8');
const world={gap:1.72,offset(p,d,u,v){
  const x=[0,1,0,-1][d],y=[-1,0,1,0][d];
  return {x:p.x-y*u+x*v,y:p.y+x*u+y*v};
}};
function render(n,id,boss,defer,scene='palace'){
  const root={MacarWorld:world};
  vm.runInNewContext(source,root);
  const area={x:0,y:0,z:0,size:5,roof:4.5,scene,seed:1,ix:1,
    props:[],posts:[],anchor:{d:0},exits:[-1,-1,-1,-1],boss};
  const arrival={...area,x:-20,scene:'lift',ix:0,boss:false};
  const result=root.MacarStone.build({world:{areas:[arrival,area]},s:{n},rooms:[{id:'arrival'},{id}]},defer);
  const batches=defer?result.visible():result.batches;
  const floor=[],wall=[],other=[];
  for(const b of batches)for(let i=0;i<b.data.length;i+=8){
    const v=Array.from(b.data.slice(i,i+8));
    if(b.key==='cloth'&&Math.abs(v[0])<6){
      if(v[2]===Math.fround(.018))floor.push(v);
      else if(v[2]>1.48)wall.push(v);
      else other.push([b.key,v]);
    }else other.push([b.key,v]);
  }
  return {floor,wall,other,lights:JSON.stringify(result.lights)};
}
for(const defer of [false,true]){
  const eye=render(8,'beholder-lair',true,defer),ordinary=render(8,'other',true,defer);
  assert.deepEqual(eye.other,ordinary.other,'all non-target mesh vertices and lift unchanged');
  assert.equal(eye.lights,ordinary.lights,'lamps unchanged');
  for(const [kind,expected] of [['floor',[.62/1.53,1.12/.51,.72/1.28]],['wall',[.69/1.45,1.16/.47,.76/1.3]]]){
    assert(eye[kind].length>0,kind+' cloth exists');
    assert.equal(eye[kind].length,ordinary[kind].length);
    for(let i=0;i<eye[kind].length;i++){
      const v=eye[kind][i],o=ordinary[kind][i];
      assert(v.every(Number.isFinite),'finite mesh');
      assert.deepEqual(v.slice(0,5),o.slice(0,5),'geometry and UVs unchanged');
      for(let j=0;j<3;j++)assert(Math.abs(v[j+5]/o[j+5]-expected[j])<1e-5,'Eye '+kind+' cloth RGB');
    }
  }
  for(const [n,boss,scene] of [[5,true,'palace'],[8,false,'palace'],[8,true,'chapel']]){
    assert.deepEqual(render(n,'beholder-lair',boss,defer,scene),render(n,'other',boss,defer,scene),'non-target room unchanged');
  }
}
console.log('Eye hall floor and wall weave: eager and deferred mesh verified');
