'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('./View'),'utf8');
const start=source.indexOf('    function fighter(m,z,');
const end=source.indexOf('    for(const m of g.corpses',start);
assert(start>=0&&end>start);
const section=source.slice(start,end);
const scalar="        const dx=B[0]-A[0],dy=B[1]-A[1],dz=B[2]-A[2];\n        const len=Math.hypot(dx,dy,dz)||1,nx=dx/len,ny=dy/len,nz=dz/len;\n        // Scalar cross products avoid temporary vectors for every mesh segment.\n        const ry0=Math.abs(nz)>.9?1:0,rz0=1-ry0;\n        const ux0=ny*rz0-nz*ry0,uy0=nz*0-nx*rz0,uz0=nx*ry0-ny*0;\n        const l=Math.hypot(ux0,uy0,uz0)||1,ux=ux0/l,uy=uy0/l,uz=uz0/l;\n        const vx=ny*uz-nz*uy,vy=nz*ux-nx*uz,vz=nx*uy-ny*ux;";
const vector="        const d=B.map((v,i)=>v-A[i]), len=Math.hypot(...d)||1, n=d.map(v=>v/len);\n        const ref=Math.abs(n[2])>.9?[0,1,0]:[0,0,1];\n        const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];\n        let u=cross(n,ref), l=Math.hypot(...u)||1;u=u.map(v=>v/l);const v=cross(n,u);";
const scalarOffsets="          const x=ux*rx*cos+vx*ry*sin;\n          const y=uy*rx*cos+vy*ry*sin;\n          const h=uz*rx*cos+vz*ry*sin;";
const vectorOffsets="          const x=u[0]*rx*cos+v[0]*ry*sin;\n          const y=u[1]*rx*cos+v[1]*ry*sin;\n          const h=u[2]*rx*cos+v[2]*ry*sin;";
const scalarPoint="            rings[j][i]=project(A[0]+dx*t+r*x,A[1]+dy*t+r*y,A[2]+dz*t+r*h);";
const vectorPoint="            rings[j][i]=project(A[0]+d[0]*t+r*x,A[1]+d[1]*t+r*y,A[2]+d[2]*t+r*h);";
assert(section.includes(scalar)&&section.includes(scalarOffsets)&&section.includes(scalarPoint),'Fighter segment basis must not allocate temporary vectors');
const reference=section.replace(scalar,vector).replace(scalarOffsets,vectorOffsets).replace(scalarPoint,vectorPoint);
const factory=code=>new Function('renderer','p','quad',code+'return fighter;');
let poses=0,faces=0;
for(const soft of [false,true])for(const art of ['skeleton','ogre','goblinKing','kobold','orc','duergar']){
  for(const yaw of [0,.91,Math.PI,4.7])for(const pose of [
    [0,0,0,0,0,0,false],[0,.8,0,0,.05,.02,false],[0,0,.95,.3,0,0,false],
    [.84,0,0,0,0,0,false],[Math.PI/2,0,0,0,0,0,true]]){
    const m={art,key:art==='skeleton'?'fangedSkeleton':art,size:1.7,x:2,y:3,yaw,attack:'Sweep'};
    if(pose[0])m.fallenAt=1;
    const a=[],b=[],p={x:2.6,y:3.3};
    factory(reference)({soft},p,(...face)=>a.push(face))(m,.17,...pose);
    factory(section)({soft},p,(...face)=>b.push(face))(m,.17,...pose);
    assert.deepEqual(b,a,'Scalar basis must preserve exact emitted geometry');
    assert(b.length>0);
    poses++;faces+=b.length;
  }
}
console.log('Fighter scalar basis: '+poses+' pose comparisons, '+faces+' identical quadrilaterals');
