'use strict';
const assert=require('node:assert/strict');
const {pose,draw,timing}=require('./Maul');
const widthAt=y=>10+(y+399)*4/829;
function capture(rig){
  let path=[],fills=[],seams=[],fillStyle,strokeStyle;
  const context={
    clearRect(){},save(){},restore(){},scale(){},translate(){},rotate(){},clip(){},
    createLinearGradient(){return {stops:[],addColorStop(at,color){this.stops.push(color);}};},
    beginPath(){path=[];},moveTo(x,y){path.push([x,y]);},lineTo(x,y){path.push([x,y]);},closePath(){},
    set fillStyle(v){fillStyle=v;},set strokeStyle(v){strokeStyle=v;},
    fill(){fills.push({path:path.slice(),style:fillStyle});},
    stroke(){if(strokeStyle==='#a18561')seams.push(path.slice());}
  };
  draw({width:1280,height:960,getContext:()=>context},rig);
  return {fills,seams};
}
for(const quiet of [false,true])for(const rite of [false,true])for(const state of [
  {remaining:timing.duration-.16},{remaining:timing.duration-.25},
  {remaining:timing.duration-.36},{digging:.2},{digging:.2,blocking:.5},
  {interruptedDig:.2,remaining:timing.duration-.04}
]){
  const rig=pose({...state,quiet,rite});
  assert.ok(rig.opacity>0);
  const {fills,seams}=capture(rig);
  const wraps=fills.filter(f=>f.style?.stops?.includes('#594332'));
  assert.equal(wraps.length,2,'Both grip anchors need distinct leather wraps');
  for(const [i,centre] of [-215,-100].entries()){
    const ys=wraps[i].path.map(p=>p[1]);
    assert.equal(Math.min(...ys),centre-37);
    assert.equal(Math.max(...ys),centre+37);
    for(const [x,y] of wraps[i].path)assert.ok(Math.abs(x)<=widthAt(y)+1e-9);
  }
  assert.equal(seams.length,14);
  for(const line of seams)for(const [x,y] of line)assert.ok(Math.abs(x)<widthAt(y));
}
for(const state of [{},{blocking:true},{quiet:true}]){
  const rig=pose(state);assert.equal(rig.opacity,0);assert.equal(capture(rig).fills.length,0);
}
console.log('Maul grip wraps, seam containment and strike-only visibility passed');
