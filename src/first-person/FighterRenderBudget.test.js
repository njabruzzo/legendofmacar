'use strict';
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const source=readFileSync(join(__dirname,'View.js'),'utf8');
const start=source.indexOf('    function fighter(');
const end=source.indexOf('    for(const m of g.corpses',start);
assert(start>=0&&end>start,'fighter renderer source');
const build=new Function('Math','p','renderer','quad',source.slice(start,end)+'\nreturn fighter;');

for(const soft of [false,true]){
  for(const [art,key,fullFaces,softFaces,budget] of [
    ['skeleton','skeleton',1170,780,soft?16:20],
    ['skeleton','fangedSkeleton',1230,820,soft?16:20],
    ['ogre','ogress',640,480,soft?18:22]
  ]){
    for(const yaw of [0,1.2,3.2,-.7]){
      for(const pose of [
        [.1,0,0,0,0,0,0,false],
        [.1,0,.85,.1,.3,.06,-.05,false],
        [.1,0,0,.9,0,-.03,.06,false],
        [.1,Math.PI/2,0,0,0,0,0,true]
      ]){
        let trigCalls=0,faces=0;
        const math=Object.create(Math);
        math.sin=x=>{trigCalls++;return Math.sin(x);};
        math.cos=x=>{trigCalls++;return Math.cos(x);};
        const fighter=build(math,{x:4,y:8},{soft},(material,a,b,c,d,tone)=>{
          faces++;
          assert(typeof material==='string');
          for(const point of [a,b,c,d,tone])assert(point.every(Number.isFinite));
        });
        fighter({art,key,yaw,size:1.8,x:1,y:2,fallenAt:pose[1]?0:undefined},...pose);
        assert.equal(faces,soft?softFaces:fullFaces,key+' face count');
        assert(trigCalls<=budget,key+' redundant pose trigonometry: '+trigCalls);
      }
    }
  }
}
console.log('96 fighter poses: finite geometry, expected face counts and bounded trigonometry');
