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
function viewport(width,height,layer){
  let camera,rig;
  const ctx={createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},
    putImageData(){},drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
    fillRect(){},createRadialGradient(){return {addColorStop(){}};}};
  const canvas=()=>({clientWidth:width,clientHeight:height,style:{},getContext:type=>type==='2d'?ctx:null});
  const elements={};
  if(layer){
    elements.game={...canvas(),getBoundingClientRect:()=>({left:0,top:0})};
    elements.maul={...canvas(),getBoundingClientRect:()=>layer};
  }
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

for(const [w,h,yaw,layer] of [[390,844,0],[320,568,0],[390,844,-.1],
    [1024,768,0,{left:0,top:192,width:1024,height:768}],
    [1280,720,0,{left:0,top:0,width:1280,height:960}],
    [844,390,0,{left:164.602,top:22.142,width:514.797,height:386.094}]]){
  test('Mining contact at '+w+'×'+h+" yaw "+yaw,()=>{
    const {g,ore}=mine(maul.timing.dig*.36);
    g.p.yaw+=yaw;
    const render=viewport(w,h,layer);
    const {camera,rig}=render(g);
    const target=world.offset(ore,ore.d,layer?-.18:0,-.46);
    const delta=[target.x-camera.eye[0],target.y-camera.eye[1],ore.z+(layer?1.36:.92)-camera.eye[2]];
    const dot=axis=>axis.reduce((sum,v,i)=>sum+v*delta[i],0);
    const depth=dot(camera.forward);
    assert(depth>0);
    const x=w*.5*(1+dot(camera.right)*camera.scale[0]/depth);
    const y=h*.5*(1-dot(camera.up)*camera.scale[1]/depth);
    // Portrait CSS anchors the 1280×960 hand canvas at bottom right at 125vw.
    const scale=1.25*w/1280;
    const miss=layer?Math.hypot(layer.left+rig.head.x*layer.width/1280-x,layer.top+rig.head.y*layer.height/960-y):
      Math.hypot(w+(rig.head.x-1280)*scale-x,h+(rig.head.y-960)*scale-y);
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

test('Landscape mining without layout metrics keeps its original stroke',()=>{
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

test('Portrait mining keeps both wrists within reach throughout the stroke',()=>{
  for(const [w,h,yaw,pitch,bob] of [[390,844,-.1,0,0],[360,900,0,0,0],
    [320,1080,-.64,-.55,0],[320,1080,.64,-.55,.8]]){
    const {g}=mine(.001);
    const render=viewport(w,h);
    // Hold the camera at a fixed attitude, including the peak of a stride.
    g.p.yaw+=yaw;g.p.pitch=pitch;g.bob=bob;g.pace=1.33*1.5;
    function check(ms){
      const {rig}=render(g);
      // In the 1280×960 camera, shoulders sit at 1 m and wrists at
      // 1.30 m. Unproject both with the 900 px focal length.
      rig.grips.forEach((hand,i)=>{
        const shoulderX=i?1240:450;
        const dx=((hand.x-640)*1.3-(shoulderX-640))/900;
        const dy=((hand.y-480)*1.3-600)/900;
        const reach=Math.hypot(dx,dy,.3);
        assert(reach<1.2,w+'×'+h+' wrist '+i+' reached '+reach+' m at '+ms+' ms');
      });
      for(const [part,y] of [[rig.head,-390],[rig.grips[0],-215],[rig.grips[1],-100],[rig.pommel,0]]){
        const expected=maul.point(rig,0,y);
        assert(Math.hypot(part.x-expected.x,part.y-expected.y)<1e-6,'Detached shaft at '+ms+' ms');
      }
    }
    for(let ms=0;ms<=maul.timing.dig*1000;ms+=5){
      g.timers.dig=maul.timing.dig-ms/1000;
      check(ms);
    }
    g.timers.dig=maul.timing.dig*.64;
    g.command('attack');
    assert(g.timers.swing>0);
    for(let ms=0;ms<=120;ms+=5){
      check(ms);
      g.tick(.005);
    }
  }
});
