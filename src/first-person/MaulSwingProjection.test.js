'use strict';
const assert=require('node:assert/strict');
const {pose,point,swingProjection,swingArms,upperArmMesh,draw}=require('./Maul');
const corners=[[-113,-420],[-81,-455],[109,-455],[127,-432],[127,-375],[-101,-356]];
let moved=0,headDrop=0;
for(const rite of [0,.5,1])for(const walk of [-1,1])for(const sway of [-1,1])for(let ms=0;ms<=570;ms+=5){
  const p=pose({rite,remaining:ms/1000,walk,sway,time:ms/17});
  const {scale,x,y}=swingProjection(p);
  const map=h=>({x:h.x*scale+x,y:h.y*scale+y});
  assert(scale>=.85&&scale<=1);
  if(scale<1)moved++;
  headDrop+=map(p.head).y-p.head.y;
  for(const h of p.grips)assert(map(h).y<=676+1e-9);
  const [a,b]=p.grips.map(map);
  assert(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-115*scale)<1e-8);
  for(const [u,v] of corners){
    const q=map(point(p,u,v));
    assert(q.x>=258&&q.x<=1278,'Projected hammer cropped in portrait');
  }
}
assert(moved>1300&&headDrop>60000);
for(const quiet of [true,false])for(const rite of [0,1])for(let i=0;i<=100;i++){
  const params=[{}, {blocking:i/100}, {digging:.42*i/100}, {casting:true,remaining:.74*i/100}];
  if(quiet)params.push({remaining:.57*i/100});
  for(const param of params)assert.deepEqual(swingProjection(pose({...param,quiet,rite})),{scale:1,x:0,y:0});
}
// Record actual canvas-space gradients and the origins of both palms.
const project=([x,y,z])=>[640+900*x/z,480+900*y/z];
const near=(a,b)=>{assert.equal(a.length,b.length);a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-7, a+' vs '+b));};
for(const remaining of [0,.55,.46,.37,.29,.15,.005]){
  const p=pose({remaining}),q=swingProjection(p),arms=swingArms(p,q);
  let matrix=[1,0,0,1,0,0];const stack=[],sleeves=[],palms=[],shafts=[];
  const world=(x,y)=>[matrix[0]*x+matrix[2]*y+matrix[4],matrix[1]*x+matrix[3]*y+matrix[5]];
  const ctx=new Proxy({
    save(){stack.push(matrix.slice());},restore(){matrix=stack.pop();},
    translate(x,y){matrix.splice(4,2,...world(x,y));},
    scale(x,y){matrix[0]*=x;matrix[1]*=x;matrix[2]*=y;matrix[3]*=y;},
    rotate(a){const [x,y,z,w,e,f]=matrix,c=Math.cos(a),s=Math.sin(a);matrix=[x*c+z*s,y*c+w*s,z*c-x*s,w*c-y*s,e,f];},
    createLinearGradient(x,y,u,v){
      const ends=[...world(x,y),...world(u,v)],origin=world(0,0),colors=[];
      return {addColorStop(_,color){
        colors.push(color);
        if(colors.join(',')==='#251719,#502d25,#87513a,#512e25,#351f1b')sleeves.push({ends,origin});
        if(colors.join(',')==='#cc915d,#935636,#4b2a22')palms.push(origin);
        if(colors.join(',')==='#241b18,#9c6c3a,#654226,#281c16')shafts.push(origin);
      }};
    }
  },{get:(o,k)=>k in o?o[k]:k==='canvas'||k==='isContextLost'?undefined:()=>{}});
  assert.equal(draw({width:1280,height:960,getContext:()=>ctx},p),true);
  assert.equal(stack.length,0);assert.equal(sleeves.length,2);assert.equal(palms.length,4);assert.equal(shafts.length,1);
  const map=h=>[h.x*q.scale+q.x,h.y*q.scale+q.y];
  for(let i=0;i<2;i++){
    const mesh=upperArmMesh(arms[i].arm.elbow,i===0),ring=mesh.rings[1];
    near(sleeves[i].origin,[0,0]);
    near(sleeves[i].ends,[...project(ring[0]),...project(ring[6])]);
    near(mesh.centers.at(-1),[i===0?450:1240,1080]);
    near(palms[i*2],map(p.grips[i]));near(palms[i*2+1],map(p.grips[i]));
  }
  near(shafts[0],map(p.pommel));
}
console.log('1380 projected poses and seven actual draw transforms preserve anchored shoulders and rigid grip spacing');
