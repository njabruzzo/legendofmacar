'use strict';
const assert=require('node:assert/strict');
const {pose,draw,forearm,forearmMesh}=require('./Maul');

// Record the compound crease paths before the wrist artwork. This checks
// the parts below the viewport too, without depending on a native canvas.
function creases(rig){
  const batches=[],stack=[];
  let path,tx=0,ty=0,angle=0;
  const world=(x,y)=>[tx+x*Math.cos(angle)-y*Math.sin(angle),ty+x*Math.sin(angle)+y*Math.cos(angle)];
  const ctx=new Proxy({
    createLinearGradient:()=>({addColorStop(){}}),
    save(){stack.push([tx,ty,angle]);},
    restore(){[tx,ty,angle]=stack.pop();},
    translate(x,y){[tx,ty]=world(x,y);},
    rotate(a){angle+=a;},
    beginPath(){path=[];},
    moveTo(x,y){path.push([world(x,y)]);},
    bezierCurveTo(a,b,c,d,x,y){path.at(-1).push(world(a,b),world(c,d),world(x,y));},
    fill(){
      if(path.length>1&&path.every(points=>points.length===7))
        batches.push({tone:this.fillStyle,path});
    }
  },{get:(obj,key)=>obj[key]??(()=>{})});
  draw({width:1280,height:960,getContext:()=>ctx},rig);
  return batches;
}
function onFace([x,y],{points}){
  return points.every(([u,v],i)=>{
    const [a,b]=points[(i+1)%points.length];
    return (a-u)*(y-v)-(b-v)*(x-u)<=1e-6;
  });
}
function check(state,index){
  const rig=pose(state),batches=creases(rig);
  assert.equal(batches.length,4,'Two fills per arm');
  assert.deepEqual(creases(rig),batches);
  const hand=rig.grips[index],{elbow}=forearm(hand,index===0);
  const {faces,centers:[,near,far]}=forearmMesh(hand,elbow);
  const [shadow,light]=batches.slice(index*2,index*2+2);
  assert.notEqual(shadow.tone,light.tone);
  assert.equal(shadow.path.length,light.path.length);
  let relief=0;
  for(const {path} of [shadow,light])for(const [a,b,c,d,e,f,end] of path){
    assert.deepEqual(a,end);
    relief+=Math.hypot(b[0]-f[0],b[1]-f[1]);
    for(const [u,v] of [[b,c],[f,e]])for(let j=0;j<=8;j++){
      const t=j/8,s=1-t;
      const p=a.map((x,i)=>s*s*s*x+3*s*s*t*u[i]+3*s*t*t*v[i]+t*t*t*d[i]);
      assert.ok(faces.some(face=>onFace(p,face)),'Fold left the visible padding');
    }
  }
  return relief/Math.hypot(far[0]-near[0],far[1]-near[1]);
}
for(const state of [{},{remaining:.37},{digging:.25},{rite:true},{remaining:.2,quiet:true}]){
  for(const i of [0,1])assert.ok(check(state,i)>0);
}
assert.ok(check({remaining:.45},0)<check({blocking:true},0),'Left sleeve relaxes at extension');
assert.ok(check({remaining:.29},1)<check({blocking:true},1),'Right sleeve relaxes at extension');
console.log('Maul folds follow the projected cloth and flatten on extension');
