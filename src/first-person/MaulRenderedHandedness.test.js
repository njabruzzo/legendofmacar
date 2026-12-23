'use strict';
const assert=require('node:assert/strict');
const {pose,draw,point,timing,aimPose}=require('./Maul');
// Inspect the *rendered* pad transform, not just the rig's grip anchors.
// An accidentally unmirrored second fist can pass fixed-length IK tests.
let count=0;
for(const width of [390,768,1280])for(const quiet of [false,true])
for(let i=0;i<=32;i++)for(const mode of ['swing','guard','dig','aim']){
  const t=i/32;
  const rig=pose({quiet,time:t,walk:.8,sway:-.7,
    remaining:mode==='swing'?timing.duration*t:0,
    blocking:mode==='guard'?t:0,
    digging:mode==='dig'||mode==='aim'?timing.dig*t:0});
  if(mode==='aim')aimPose(rig,180,-200,.35,t);
  const pads=[],stack=[];
  let m=[1,0,0,1,0,0];
  const transform=(a,b,c,d,e,f)=>{
    const [u,v,w,x,y,z]=m;
    m=[u*a+w*b,v*a+x*b,u*c+w*d,v*c+x*d,u*e+w*f+y,v*e+x*f+z];
  };
  const project=(x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
  const ctx=new Proxy({
    save(){stack.push(m.slice());},restore(){m=stack.pop();},
    translate(x,y){transform(1,0,0,1,x,y);},
    scale(x,y){transform(x,0,0,y,0,0);},
    rotate(a){transform(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0);},
    createLinearGradient(x,y,u,v){
      // Distinctive fixed palm gradient in drawPads, after fist mirroring.
      if(x===-36&&y===-30&&u===28&&v===32)pads.push({
        origin:project(0,0),across:project(1,0),along:project(0,1)});
      return {addColorStop(){}};
    }
  },{get:(o,k)=>k in o?o[k]:()=>{}});
  assert(draw({width,height:width*.75,getContext:()=>ctx},rig));
  assert.equal(stack.length,0);
  assert.equal(pads.length,2,'Exactly two pad transforms');
  const scale=width/1280;
  for(let j=0;j<2;j++){
    const y=j===0?-215:-100,sign=j===0?1:-1;
    for(const [actual,expected] of [[pads[j].origin,point(rig,0,y)],
      [pads[j].across,point(rig,sign,y)],[pads[j].along,point(rig,0,y+1)]]){
      assert(Math.hypot(actual[0]-expected.x*scale,actual[1]-expected.y*scale)<1e-8,
        'Painted fist must stay on shaft with correct handedness');
      count++;
    }
  }
}
assert.equal(count,4752);
console.log(count+' painted grip transform comparisons passed');
