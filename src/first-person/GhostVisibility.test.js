'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const run=(name,context)=>vm.runInNewContext(fs.readFileSync(require.resolve('./'+name),'utf8'),context);
const ctx={drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
  fillRect(){},createRadialGradient(){return {addColorStop(){}};}};
const el={clientWidth:320,clientHeight:180,style:{},getContext:type=>type==='2d'?ctx:null};
const area={ix:0,x:0,y:0,size:100},actor={x:0,y:-2,art:'orbo',spirit:true,size:1.54,yaw:0};
let groups,renderedYaw,guideLight;
const env={
  MacarMaul:{pose:require('./Maul').pose,draw(){}},
  document:{getElementById:()=>el,createElement:()=>el},
  MacarWorld:{dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp:(t,a,b)=>Math.min(b,Math.max(a,t))},
  MacarFigures:{catalog:{orbo:true},draw:(actor,z,time,quiet,yaw)=>{renderedYaw=yaw;return [{key:'iron'},{key:'gold'}];}},
  MacarSoftware:()=>({soft:true,reset(){},draw(cam,stat,dynamic){groups=dynamic;guideLight=cam.lamps[31];}})
};
run('Stonework',env);
env.MacarStone.build=()=>({batches:[],shadows:[],lights:[],dressing:[]});
run('View',env);
env.MacarView.prepare();
const game={s:{n:1,ix:0},area,room:area,world:{cell:()=>area,areas:[area],floorAt:()=>0},
  p:{x:0,y:0,yaw:0,pitch:0},time:1,bob:0,pace:0,eyeZ:1.5,timers:{spell:0,swing:0,hurt:0},
  company:[actor],items:[],mobs:[],shots:[]};
function sample(side,depth=2,style='Hybrid'){
  actor.x=side;actor.y=-depth;
  env.MacarView.render(game,true,style);
  assert.equal(groups.length,env.MacarFigures.catalog.orbo?3:2);
  const opacity=groups[0].opacity??1;
  for(const part of groups)assert.equal(part.opacity??1,opacity,'Body, shield and glow must fade together');
  return opacity;
}
assert.equal(sample(0),1);
// Turning back into the company should fade the whole spirit at the camera,
// not pop a full-size shield into view at the near cutoff.
game.scout=actor;
let previous=0;
for(let i=0;i<=80;i++){
  const opacity=sample(0,.921+i/100);
  assert(opacity>=previous&&opacity-previous<.025,'Smooth fade at camera');
  assert(Math.abs(guideLight+.56*opacity)<1e-6,'Scout light fades with the guide');
  previous=opacity;
}
assert.equal(previous,1);
// Close exploration silhouettes recover contrast sooner, but the existing
// smoothness bound above still applies and the guide light tracks opacity.
assert(sample(0,1.2)>.44,'Close exploration spirit is readable');
assert(Math.abs(sample(0,1.52)-1)<1e-9,'Exploration fade fully recovers at 1.52m');
assert(Math.abs(guideLight+.56)<1e-6,'Guide light fully recovers with the spirit');

// Starting and ending combat must not dim an unobstructed flank or
// change the guide's light. An actor in the reticle still fades for aim.
const radius=1.37,flankDepth=Math.sqrt(radius*radius-1);
const flank=sample(1,flankDepth),lamp=guideLight;
game.s.combat={};
assert.equal(sample(1,flankDepth),flank,'Unobstructed guide stays visible on entering combat');
assert.equal(guideLight,lamp);
const blocked=(radius-.92)/.8;
assert(Math.abs(sample(0,radius)-.37*blocked*blocked*(3-2*blocked))<1e-9);
assert.equal(guideLight,lamp,'Aiming through the guide does not dim the room');
game.s.combat=null;
assert.equal(sample(1,flankDepth),flank,'Unobstructed guide stays visible on leaving combat');
assert.equal(guideLight,lamp);
game.scout=null;
game.s.combat={};
const center=sample(.17);
assert(center>.3&&center<.45);
actor.yaw=Math.PI/2;
assert.equal(sample(-.17,2,'Painted'),center);
assert.equal(renderedYaw,actor.yaw,'Painted enemies must not lock companions to the camera');
delete env.MacarFigures.catalog.orbo;
assert.equal(sample(-.17,2,'Painted'),center,'Missing models retain the spectral fallback');
env.MacarFigures.catalog.orbo=true;
assert.equal(sample(0,5),1);
assert.equal(sample(1.5),1);
let last=center;
for(let i=0;i<=120;i++){
  const v=sample(i/100);
  assert(v>=last&&v-last<.025,'No abrupt opacity changes on a turn');
  last=v;
}
game.s.combat=null;
assert.equal(sample(0),1,'Return to the original appearance after combat');

// The last rise frame and the first party frame share all glow geometry,
// particle phase, depth opacity and guide light, even at arm's length.
for(const quiet of [false,true])for(const guide of [false,true])for(const depth of [.9,1.32,2.3]){
  Object.assign(actor,{x:0,y:-depth,phase:1.73});
  game.scout=guide?actor:null;
  const ghost={...actor,z:0,phase:undefined,risingAt:0,riseDuration:1.4};
  game.time=quiet ? .1 : 1.4;
  game.revivals=[ghost];
  env.MacarView.render(game,quiet);
  const rise=groups,light=guideLight;
  game.revivals=[];
  env.MacarView.render(game,quiet);
  assert.deepEqual(groups,rise);
  assert.equal(guideLight,light);
  if(depth<=.92)assert.equal(groups.length,0,'Invisible spirits leave no depth mask');
  else assert.ok(groups.length>0);
}
game.scout=null;

// Dormant brothers show a low blue light, never a standing ghost.
// The landmark disappears when the awakening takes over.
game.company=[];
const remains={...actor,z:0,dormant:true};
game.items=[remains];
function wisp(depth,quiet=true){
  remains.y=-depth;
  env.MacarView.render(game,quiet);
  assert.deepEqual(Array.from(groups,b=>b.key),['aura']);
  const data=groups[0].data;
  assert(data.every(Number.isFinite));
  return data;
}
const distant=wisp(14),near=wisp(2);
assert(near[5]>distant[5],'The wisp brightens as Macar approaches');
game.time+=.5;
assert.deepEqual(wisp(2),near,'Reduced motion keeps the wisp steady');
assert.notDeepEqual(wisp(2,false),near,'The wisp moves in normal mode');
const other={...remains,x:1};
game.items.push(other);
env.MacarView.render(game,true);
assert.equal(groups[0].data.length,near.length*2,'Each fallen brother has a separate marker');
game.items=[other];
env.MacarView.render(game,true);
assert.equal(groups[0].data.length,near.length,'Awakening one leaves the other marker intact');
game.items=[];
env.MacarView.render(game,true);
assert.equal(groups.length,0,'No residual wisp after recruitment');

// The software pass must retain the opaque backdrop and apply alpha once,
// even where two surfaces of the same ghost overlap.
run('Software',env);
let pixel;
ctx.createImageData=(w,h)=>({data:new Uint8ClampedArray(w*h*4)});
ctx.getImageData=()=>({data:new Uint8ClampedArray([100,100,100,255])});
ctx.putImageData=frame=>{pixel=frame.data[4*(8*16+7)+2];};
const renderer=env.MacarSoftware({width:16,height:16,getContext:()=>ctx},
  key=>({kind:key==='aura'?4:5,c:{width:1,height:1,getContext:()=>ctx}}));
function draw(key,opacity,count){
  const q=env.MacarStone.batches();
  q.quad(key,[-1,2,-1],[1,2,-1],[1,2,1],[-1,2,1]);
  const part=q.finish()[0];
  renderer.draw({eye:[0,0,0],forward:[0,1,0],right:[1,0,0],up:[0,0,1],scale:[1,1],mist:[0,0,0]},
    [],Array(count).fill({...part,opacity}));
  return pixel;
}
for(const key of ['soul-iron','aura']){
  const full=draw(key,undefined,1),faded=draw(key,center,1);
  assert(faded>0&&Math.abs(full*center-faded)<1);
  if(key!=='aura')assert.equal(draw(key,center,2),faded);
  assert.equal(draw(key,undefined,1),full);
}
console.log('Near-camera and combat companion fade, shield, aura, painted fallback and depth blending passed.');
