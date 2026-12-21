'use strict';
const assert=require('node:assert/strict');
const {pose,forearm,pommelOcclusion,draw,timing}=require('./Maul');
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
    const plate=[[-29,32],[29,32],[50,end],[0,end+17],[-50,end]];
    const local=([x,y])=>{
      const u=rig.x+x*c-y*s-hand.x,v=rig.y+x*s+y*c-hand.y;
      return [u*ac+v*as,v*ac-u*as];
    };
    for(const [x,y] of mask){
      assert(x>=-18-1e-7&&x<=18+1e-7&&y>=-74-1e-7&&y<=12+1e-7);
      assert(inside(local([x,y]),plate),'Mask must lie inside rear plate');
    }
    for(const x of [-15,-8,0,8,15])for(const y of [-74,-68,-61,-54,-50,-25,-11,0,10]){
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
