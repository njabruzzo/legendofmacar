'use strict';
const assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('./Play'),'utf8');
const start=source.indexOf('  function soundscape(){'),end=source.indexOf('  function audioStart(){',start);
assert.ok(start>=0&&end>start);
const call=new Function('g','signal',`
  const document={hidden:false};
  const opts={sound:true},air={gain:{setTargetAtTime(){}}},pan={pan:{setTargetAtTime(){}}};
  const sound={state:'running',currentTime:0},buses={ambience:{}};
  const MacarScore={signal};
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const bearing=(a,b)=>Math.atan2(b.x-a.x,a.y-b.y);
  let nextCall=0,drip=100;
  function noise(){}
  `+source.slice(start,end)+';soundscape();soundscape();');
const left={x:-3,y:-1,ix:0,spirit:true,dormant:true,act:'pordoom'};
const right={x:3,y:-1,ix:0,spirit:true,dormant:true,act:'talpor'};
function signals(goal,yaw=0){
  const result=[];
  const g={area:{ix:0},floor:{open:{}},s:{n:1,combat:null},p:{x:0,y:0,yaw},
    items:[left,right],guide:{ix:0,goal},time:1};
  call(g,(_,bus,theme,x,volume)=>result.push({x,volume}));
  return result;
}
assert.equal(signals(right).length,1,'Respect call cooldown');
assert.ok(signals(right)[0].x>.9,'Compass target on right must sound on right');
assert.ok(signals(left)[0].x<-.9,'Compass target on left must sound on left');
assert.ok(signals(right,Math.PI)[0].x<-.9,'Audio pans relative to camera');
assert.equal(signals({x:0,y:0,ix:0}).length,0,'Pinned room is not a fallen brother');
assert.equal(signals({...right,x:30}).length,0,'No call outside audible range');
assert.equal(signals(null).length,0,'No call without compass goal');
console.log('Fallen brother calls follow exact compass target and listener heading');
