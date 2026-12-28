'use strict';
const assert=require('node:assert/strict');
const {pose,timing,swingArms,swingProjection,upperArmMesh,forearmMesh,aimPose,draw}=require('./Maul');
const project=([x,y,z])=>[640+900*x/z,480+900*y/z];
let count=0;
for(const quiet of [false,true])for(let i=0;i<=32;i++){
  const t=i/32;
  for(const state of [{remaining:timing.duration*t},{blocking:t},
    {digging:timing.dig*t},{casting:true,remaining:timing.cast*t}]){
    const rig=pose({...state,quiet,time:t,walk:.8,sway:-.7});
    aimPose(rig,75*Math.sin(i),-40,.2*Math.cos(i),.8);
    const fills=[];
    const ctx=new Proxy({
      createLinearGradient(...ends){return {ends,colors:[],addColorStop(_,c){this.colors.push(c);}};},
      fill(){const g=this.fillStyle;if(g?.colors?.length===5&&
        (g.colors[0]==='#251719'||g.colors[2]==='#ae5b36')&&g.ends[0]>100)
        fills.push(g.ends);}
    },{get:(o,k)=>k in o?o[k]:()=>{}});
    draw({width:1280,height:960,getContext:()=>ctx},rig);
    const expected=[];
    for(let j=0;j<2;j++){
      const {target:hand,arm:{elbow}}=swingArms(rig,swingProjection(rig))[j],left=j===0;
      for(const ring of [upperArmMesh(elbow,left).rings[1],forearmMesh(hand,elbow).rings[2]])
        expected.push([...project(ring[0]),...project(ring[6])]);
    }
    assert.deepEqual(fills,expected);
    assert(fills.flat().every(Number.isFinite));
    count+=fills.length;
  }
}
assert.equal(count,1056);
console.log(count+' cloth gradient endpoints follow projected sleeve rings');
