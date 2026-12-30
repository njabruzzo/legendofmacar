'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');

// Inspect the same dynamic batches submitted to both renderers.
const ctx={drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
  fillRect(){},createRadialGradient(){return {addColorStop(){}};}};
const el={clientWidth:320,clientHeight:180,style:{},getContext:type=>type==='2d'?ctx:null};
const area={ix:0,x:0,y:0,size:100};
let batches;
const env={
  MacarMaul:{pose:require('./Maul').pose,draw(){}},
  document:{getElementById:()=>el,createElement:()=>el},
  MacarWorld:{dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp:(v,a,b)=>Math.min(b,Math.max(a,v))},
  MacarSoftware:()=>({soft:true,reset(){},draw(cam,stat,groups){batches=Object.fromEntries(groups.map(g=>[g.key,Array.from(g.data)]));}})
};
const load=name=>vm.runInNewContext(fs.readFileSync(require.resolve('./'+name),'utf8'),env);
load('Models');load('Stonework');
const body={act:'pordoom',art:'pordoom',spirit:true,dormant:true,ix:0,x:0,y:-3,z:1.5};
const game={s:{n:1,ix:0},area,room:area,world:{cell:()=>area,areas:[area],floorAt:()=>body.z},
  p:{x:0,y:0,yaw:0,pitch:-.45},time:1,bob:0,pace:0,eyeZ:3,timers:{spell:0,swing:0,hurt:0},
  company:[],items:[body],mobs:[],shots:[]};
env.MacarStone.build=()=>({batches:[],shadows:[],lights:[],dressing:[]});
load('View');env.MacarView.prepare();
function sample(quiet){
  env.MacarView.render(game,quiet);
  assert(batches.aura?.length,'Fallen body retains an interaction cue');
  for(const [key,data] of Object.entries(batches)){
    assert(key==='aura'||key==='glare','Dormant markers must not render standing ghost art');
    assert(data.every(Number.isFinite));
    for(let i=2;i<data.length;i+=8){
      assert(data[i]>=body.z,'Marker sinks below floor');
      assert(data[i]<=body.z+.30,'Dormant marker rises above the fallen body');
    }
  }
  return batches;
}
for(const yaw of [0,.3,-.3])for(const z of [0,1.5,4]){
  game.p.yaw=yaw;body.z=z;game.eyeZ=z+1.5;
  for(const time of [0,.45,1.2,5]){
    game.time=time;sample(false);
  }
  const still=sample(true);
  game.time+=1;assert.deepEqual(sample(true),still,'Reduced motion keeps the cue still');
}
game.items=[];env.MacarView.render(game,true);
assert(!batches.aura&&!batches.glare,'Marker disappears when the dormant interaction is removed');
console.log('Fallen dwarf markers remain grounded at varied heights and camera angles; reduced motion and removal passed.');

// Before the spirit stands up, the light in front of the rubble should
// fade at the same position instead of disappearing on the Use frame.
Object.assign(body,{burialYaw:1.95,size:1.54,yaw:0});
game.items=[body];
game.time=0;
game.p.yaw=0;
const marker=sample(false).aura;
game.items=[];
game.revivals=[{...body,risingAt:0,riseDuration:1.4}];
function edge(time,quiet=false){
  game.time=time;
  env.MacarView.render(game,quiet);
  const data=batches.aura||[],vertices=[];
  for(let i=0;i<data.length;i+=8){
    if(Math.abs(data[i+1]+2.25)<1e-5)vertices.push(...data.slice(i,i+8));
  }
  return vertices;
}
assert.deepEqual(edge(0),marker);
const halfway=edge(.11);
assert.equal(halfway.length,marker.length);
assert(Math.abs(halfway[5]-marker[5]/2)<1e-5);
assert.deepEqual(edge(.22),[]);
assert.deepEqual(edge(0,true),[]);
