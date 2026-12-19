'use strict';
const assert=require('node:assert/strict');
const {pose,timing}=require('./Maul');
function near(a,b,label){
  for(const key of ['x','y','angle'])assert(Math.abs(a[key]-b[key])<1e-6,label+' '+key);
  for(let i=0;i<2;i++)assert(Math.hypot(a.grips[i].x-b.grips[i].x,a.grips[i].y-b.grips[i].y)<1e-6,label+' grip');
}
let cases=0;
for(const rite of [0,.25,.5,.75,1])for(const quiet of [false,true])for(const blocking of [0,.5,1]){
  const state={rite,quiet,blocking,time:1.7,walk:.6,sway:-.4};
  const idle=pose(state);
  near(pose({...state,digging:timing.dig}),idle,'Start mining from current stance');
  near(pose({...state,digging:1e-7}),idle,'Finish mining into current stance');
  cases+=2;
  for(const digging of [.04,.13,.24,.36])for(const casting of [false,true]){
    const before=pose({...state,digging});
    const start=pose({...state,remaining:casting?timing.cast:timing.duration,casting,interruptedDig:digging});
    near(start,before,'Interrupt mining without a hand jump');
    cases++;
  }
}
console.log(cases+' mining stance and interrupted pose transitions passed');
