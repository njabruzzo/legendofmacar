'use strict';
const assert=require('node:assert/strict');
const {pose,timing,draw,swingArms,swingProjection}=require('./Maul');
let cases=0;
for(const quiet of [false,true])for(const rite of [false,true])for(let i=0;i<=60;i++){
  const t=i/60;
  for(const state of [{remaining:timing.duration*t},{blocking:t},{digging:timing.dig*t}]){
    const rig=pose({...state,quiet,rite,time:t,walk:.7,sway:-.5});
    const marks=[],bevels=[];let path=[],depth=0;
    const ctx=new Proxy({
      createLinearGradient:()=>({addColorStop(){}}),
      beginPath(){path=[];},moveTo(x,y){path.push([x,y]);},lineTo(x,y){path.push([x,y]);},
      save(){depth++;},restore(){depth--;},
      stroke(){if(['#10192355','#d4ded933'].includes(this.strokeStyle))marks.push([this.strokeStyle,path.slice()]);},
      fill(){if(['#d9e2df55','#10151d88'].includes(this.fillStyle))bevels.push([this.fillStyle,path.slice()]);}
    },{get(target,key){return key in target?target[key]:(()=>{});}});
    draw({width:1280,height:960,getContext:()=>ctx},rig);
    assert.equal(depth,0);
    assert.equal(marks.length,4,'Two batched wear paths per bracer');
    assert.equal(bevels.length,4,'Two depth faces per bracer');
    for(let side=0;side<2;side++){
      const end=swingArms(rig,swingProjection(rig))[side].local.length*.64,sign=side===0?-1:1;
      for(const [color,points] of marks.slice(side*2,side*2+2)){
        assert.equal(points.length,8);
        for(const [x,y] of points){
          assert(Number.isFinite(x)&&Number.isFinite(y));
          assert(x*sign>=23&&x*sign<=41&&y>48&&y<end-9);
          const plateWidth=35+21*(y-32)/(end-32);
          assert(Math.abs(x)<plateWidth-2,'Wear must stay within plate');
        }
      }
      for(const [color,points] of bevels.slice(side*2,side*2+2)){
        assert.equal(points.length,4);
        for(const [x,y] of points){
          assert(Number.isFinite(x)&&Number.isFinite(y));
          assert(y>=48&&y<=end-12);
          assert(Math.abs(x)<=35+21*(y-32)/(end-32)-.99,'Bevel must remain inside its metal plate');
        }
      }
    }
    cases++;
  }
}
console.log(cases+' deterministic bracer relief poses passed');
