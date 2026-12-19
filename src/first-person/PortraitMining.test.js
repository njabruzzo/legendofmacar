'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm');
require('./Adventure.test');
const world=require('./Underworld'),maul=require('./Maul');
const book=require('../campaign/maps/campaign-levels.json');

function mine(elapsed){
  const g=new world.Expedition(book,null,()=>.6);
  for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
  const ore=g.items.find(a=>a.act==='ore');
  g.s.ix=ore.ix;
  Object.assign(g.p,world.offset(ore,ore.d,0,-2),{yaw:Math.PI,pitch:0});
  g.mobs=[];
  g.command('use');
  g.tick(elapsed);
  assert(g.timers.ore>0&&g.timers.dig>0);
  g.items=g.items.filter(a=>a.act==='mined');
  return {g,ore};
}

// Capture the camera and retained hand layer without rasterizing the dungeon.
function viewport(width,height){
  let camera,rig;
  const ctx={createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},
    putImageData(){},drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
    fillRect(){},createRadialGradient(){return {addColorStop(){}};}};
  const canvas=()=>({clientWidth:width,clientHeight:height,style:{},getContext:type=>type==='2d'?ctx:null});
  const elements={};
  const env={
    document:{getElementById:id=>elements[id]??=canvas(),createElement:canvas},
    MacarWorld:world,MacarMaul:{...maul,draw(_,pose){rig=pose;}},
    MacarSoftware:()=>({soft:true,reset(){},draw(cam){camera=cam;}})
  };
  const load=name=>vm.runInNewContext(fs.readFileSync(require.resolve('./'+name),'utf8'),env);
  load('Models');load('Stonework');
  env.MacarStone.build=()=>({batches:[],shadows:[],lights:[],dressing:[]});
  load('View');env.MacarView.prepare();
  return (g,quiet=false)=>{
    env.MacarView.render(g,quiet);
    return {camera,rig};
  };
}

for(const [w,h,yaw] of [[390,844,0],[320,568,0],[390,844,-.1]]){
  test('Portrait mining contact at '+w+'×'+h+" yaw "+yaw,()=>{
    const {g,ore}=mine(maul.timing.dig*.36);
    g.p.yaw+=yaw;
    const render=viewport(w,h);
    const {camera,rig}=render(g);
    const target=world.offset(ore,ore.d,0,-.46);
    const delta=[target.x-camera.eye[0],target.y-camera.eye[1],ore.z+.92-camera.eye[2]];
    const dot=axis=>axis.reduce((sum,v,i)=>sum+v*delta[i],0);
    const depth=dot(camera.forward);
    assert(depth>0);
    const x=w*.5*(1+dot(camera.right)*camera.scale[0]/depth);
    const y=h*.5*(1-dot(camera.up)*camera.scale[1]/depth);
    // Portrait CSS anchors the 1280×960 hand canvas at bottom right at 125vw.
    const scale=1.25*w/1280;
    const miss=Math.hypot(w+(rig.head.x-1280)*scale-x,h+(rig.head.y-960)*scale-y);
    assert(miss<4,'Maul missed the mineral by '+miss+' CSS pixels');
    assert.deepEqual(render(g,true).rig.head,maul.pose({digging:g.timers.dig,quiet:true}).head);
  });
}

test('Attacking before the ore breaks preserves the current head and grips',()=>{
  const {g}=mine(.1);
  const render=viewport(390,844);
  const before=render(g).rig;
  g.command('attack');
  assert(g.timers.swing>0);
  assert.equal(g.timers.ore,0);
  const after=render(g).rig;
  assert.deepEqual(after.head,before.head);
  assert.deepEqual(after.grips,before.grips);
});

test('A later cache dig never reaches back to the interrupted seam',()=>{
  const {g}=mine(.1);
  g.command('attack');
  for(let i=0;i<14;i++)g.tick(.05);
  g.timers.dig=maul.timing.dig*.64;
  const {rig}=viewport(390,844)(g);
  const ordinary=maul.pose({digging:g.timers.dig,time:g.time});
  assert.deepEqual(rig.head,ordinary.head);
});

test('Landscape mining keeps its original stroke',()=>{
  const {g}=mine(maul.timing.dig*.36);
  const {rig}=viewport(800,450)(g);
  assert.deepEqual(rig.head,maul.pose({digging:g.timers.dig,time:g.time}).head);
});

test('A cached simulation without the mining marker keeps its original windup',()=>{
  const {g}=mine(.1);
  delete g.interruptedOre;
  const render=viewport(390,844);
  const before=render(g).rig;
  assert.deepEqual(before.head,maul.pose({digging:g.timers.dig,time:g.time}).head);
  g.command('attack');
  delete g.interruptedOre;
  assert.deepEqual(render(g).rig.head,before.head);
});
