'use strict';
const assert=require('node:assert/strict');
const {pose,forearm,pommelOcclusion,draw,timing,swingProjection,swingArms}=require('./Maul');
let cases=0,covered=0,clear=0;
function inside(p,plate){
  let positive=false,negative=false;
  for(let i=0;i<plate.length;i++){
    const a=plate[i],b=plate[(i+1)%plate.length];
    const cross=(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
    if(cross>1e-7)positive=true;if(cross< -1e-7)negative=true;
  }
  return !(positive&&negative);
}
for(const rite of [0,.5,1])for(const quiet of [false,true])
for(const sway of [-1,0,1])for(let i=0;i<=60;i++){
  const t=i/60;
  for(const state of [{blocking:t},{remaining:timing.duration*t},{digging:timing.dig*t}]){
    const rig=pose({...state,rite,quiet,sway,walk:sway,time:t});
    const arm=forearm(rig.grips[1],false),mask=pommelOcclusion(rig,arm);
    const end=arm.length*.64,hand=rig.grips[1],c=Math.cos(rig.angle),s=Math.sin(rig.angle);
    const ac=Math.cos(arm.angle),as=Math.sin(arm.angle);
    const plate=[[-35,32],[35,32],[56,end],[0,end+17],[-56,end]];
    const local=([x,y])=>{
      const u=rig.x+x*c-y*s-hand.x,v=rig.y+x*s+y*c-hand.y;
      return [u*ac+v*as,v*ac-u*as];
    };
    for(const [x,y] of mask){
      assert(x>=-18-1e-7&&x<=18+1e-7&&y>=-54-1e-7&&y<=12+1e-7);
      assert(inside(local([x,y]),plate),'Mask must lie inside rear plate');
    }
    for(const x of [-15,-8,0,8,15])for(const y of [-50,-25,-11,0,10]){
      const hit=inside(local([x,y]),plate);
      assert.equal(mask.length>0&&inside([x,y],mask),hit,'Terminal shaft occlusion must match plate');
      if(hit)covered++;else clear++;
    }
    cases++;
  }
}
assert(covered>0&&clear>0,'Both covered and exposed points must be tested');
const guard=pose({blocking:.5});
const before=JSON.stringify(guard);
assert.equal(pommelOcclusion(guard,{length:200,angle:guard.angle+Math.PI}).length,0,'A plate facing away from the terminal shaft needs no clip');
let depth=0,clipDepth=0,maskCount=0,skin=0;
const stack=[];
const ctx=new Proxy({
  save(){stack.push(clipDepth);depth++;},
  restore(){clipDepth=stack.pop();depth--;},
  clip(rule){if(rule==='evenodd'){clipDepth++;maskCount++;}},
  quadraticCurveTo(){assert.equal(clipDepth,0,'Finger outlines must not inherit pommel clip');skin++;},
  createLinearGradient(){return {addColorStop(){}};}
},{get:(o,k)=>k in o?o[k]:()=>{}});
draw({width:1280,height:960,getContext:()=>ctx},guard);
assert.equal(maskCount,1);assert.equal(depth,0);assert.equal(clipDepth,0);
assert(skin>0);assert.equal(JSON.stringify(guard),before);
console.log(cases+' terminal occlusion poses, '+covered+' covered samples, '+clear+' clear samples');

 // Compare the actual projected draw clip against a camera-space intersection.
 // Do not use pommelOcclusion to construct the expected polygon.
function intersection(subject,window){
  for(let i=0;i<window.length;i++){
    const a=window[i],b=window[(i+1)%window.length];
    const side=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
    const next=[];
    for(let j=0;j<subject.length;j++){
      const p=subject[j],q=subject[(j+1)%subject.length],d=side(p),e=side(q);
      if(d>=0)next.push(p);
      if((d>=0)!==(e>=0))next.push(p.map((v,k)=>v+(q[k]-v)*d/(d-e)));
    }
    subject=next;
  }
  return subject;
}
function area(polygon){
  if(polygon.length<3)return 0;
  const [x,y]=polygon[0];
  return Math.abs(polygon.reduce((sum,p,i)=>{
    const q=polygon[(i+1)%polygon.length];
    return sum+(p[0]-x)*(q[1]-y)-(p[1]-y)*(q[0]-x);
  },0))/2;
}
function captureProjectedMask(rig){
  let matrix=[1,0,0,1,0,0],paths=[],clips=[];
  const stack=[],world=(x,y)=>[matrix[0]*x+matrix[2]*y+matrix[4],matrix[1]*x+matrix[3]*y+matrix[5]];
  const ctx=new Proxy({
    save(){stack.push(matrix.slice());},restore(){matrix=stack.pop();},
    translate(x,y){matrix.splice(4,2,...world(x,y));},
    scale(x,y){matrix[0]*=x;matrix[1]*=x;matrix[2]*=y;matrix[3]*=y;},
    rotate(a){const [x,y,z,w,e,f]=matrix,c=Math.cos(a),s=Math.sin(a);matrix=[x*c+z*s,y*c+w*s,z*c-x*s,w*c-y*s,e,f];},
    beginPath(){paths=[];},moveTo(x,y){paths.push([world(x,y)]);},
    lineTo(x,y){paths.at(-1)?.push(world(x,y));},
    clip(rule){if(rule==='evenodd')clips.push(paths.map(p=>p.slice()));},
    createLinearGradient(){return {addColorStop(){}};}
  },{get:(o,k)=>k in o?o[k]:k==='canvas'||k==='isContextLost'?undefined:()=>{}});
  assert.equal(draw({width:1280,height:960,getContext:()=>ctx},rig),true);
  assert.equal(stack.length,0);
  assert(clips.length<=1,'At most one terminal weapon clip');
  if(!clips.length)return [];
  assert.equal(clips[0].length,2,'Clip must contain weapon rectangle and plate mask');
  return clips[0][1];
}
let projectedCases=0,wrongSpaceCases=0;
for(const rite of [0,.5,1])for(const sway of [-1,0,1])for(let i=1;i<=40;i++){
  const rig=pose({rite,sway,walk:sway,remaining:timing.duration*i/40,time:i/13});
  const projection=swingProjection(rig);
  if(projection.scale===1)continue;
  const {target,arm}=swingArms(rig,projection)[1];
  const scale=projection.scale,c=Math.cos(arm.angle),s=Math.sin(arm.angle);
  const end=arm.length*.64;
  const plate=[[-35*scale,32*scale],[35*scale,32*scale],[56*scale,end],[0,end+17*scale],[-56*scale,end]]
    .map(([x,y])=>[target.x+x*c-y*s,target.y+x*s+y*c]);
  const shaftToCamera=([x,y])=>[scale*(rig.x+x*Math.cos(rig.angle)-y*Math.sin(rig.angle))+projection.x,
    scale*(rig.y+x*Math.sin(rig.angle)+y*Math.cos(rig.angle))+projection.y];
  const window=[[-18,-54],[18,-54],[18,12],[-18,12]].map(shaftToCamera);
  const expected=intersection(plate,window),actual=captureProjectedMask(rig);
  assert(Math.abs(area(actual)-area(expected))<1e-6,'Projected draw terminal mask area must match camera-space plate intersection');
  for(const p of actual)assert(inside(p,plate)&&inside(p,window),'Rendered mask vertex outside actual plate or terminal shaft');
  // Negative control: the unscaled camera-space forearm is not shaft-local.
  const wrong=pommelOcclusion(rig,arm).map(shaftToCamera);
  if(Math.abs(area(wrong)-area(expected))>1e-6)wrongSpaceCases++;
  projectedCases++;
}
assert(projectedCases>=250&&wrongSpaceCases>=250,'Exercise projected draws that distinguish wrong-space geometry');
console.log(projectedCases+' projected draw clips; '+wrongSpaceCases+' wrong-space negative controls');
