'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm');
const {fresh}=require('./Underworld.test');

// Capture the shared geometry before rasterization, as in DigView.
const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){},
  drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
  fillRect(){},createRadialGradient(){return {addColorStop(){}};}};
const el={clientWidth:320,clientHeight:180,style:{},getContext:type=>type==='2d'?ctx:null};
let batches,camera;
const env={
  MacarCreatures:{clips:{}},MacarMaul:{pose:require('./Maul').pose,draw(){}},
  document:{getElementById:()=>el,createElement:()=>el},
  MacarWorld:require('./Underworld'),
  MacarSoftware:()=>({soft:true,reset(){},draw(cam,stat,groups){camera=cam;batches=Object.fromEntries(groups.map(g=>[g.key,g.data]));}})
};
const load=name=>vm.runInNewContext(fs.readFileSync(require.resolve('./'+name),'utf8'),env);
load('Models');load('Stonework');
env.MacarStone.build=()=>({batches:[],shadows:[],lights:[],dressing:[]});
load('View');env.MacarView.prepare();

function hall(){
  const g=fresh(482);
  for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
  return g;
}

function capture(g,m,style='Hybrid',quiet=false,time=1,eye=null){
  const dead=m.fallenAt!=null;
  const a=g.world.cell(m.x,m.y);
  g.s.ix=a.ix;
  Object.assign(g.p,eye||{x:m.x,y:m.y+3,yaw:0,pitch:-.16});
  const view=Object.assign(Object.create(g),{items:[],mobs:dead?[]:[m],corpses:dead?[m]:[],
    shots:[],company:[],time,bob:0,pace:0});
  env.MacarView.render(view,quiet,style);
  const vertices=[];
  for(const [key,data] of Object.entries(batches)){
    if(key==='shade')continue;
    for(let i=0;i<data.length;i+=8){
      const [x,y,z,,,red,green,blue]=data.slice(i,i+8);
      assert([x,y,z,red,green,blue].every(Number.isFinite),key);
      if(Math.hypot(x-m.x,y-m.y)<2.4)vertices.push({key,x,y,h:z-a.z,red,green,blue});
    }
  }
  return vertices;
}

const device=g=>g.mobs.find(m=>m.key==='earthElemental12'&&m.ix===7);
const painted=v=>v.key==='stone';
const cyan=v=>v.key==='plain'&&v.blue>1.5&&v.green>v.red;
const height=points=>Math.max(...points.map(v=>v.h));
function grounded(points){
  assert(points.length>36&&!points.some(painted));
  assert(Math.abs(Math.min(...points.map(v=>v.h)))<.001);
}

test('Floor VII Device Elemental has a cyan core and planted feet in both 3D modes',()=>{
  const g=hall(),m=device(g);
  assert.equal(m.art,'stone');
  for(const style of ['Hybrid','Prototype']){
    const live=capture(g,m,style);
    assert(live.some(cyan));
    grounded(live);
    assert(height(live)>m.size*.6);
    const moving={...m,walking:true,travelled:.25,moveForward:1};
    grounded(capture(g,moving,style));
    const still=capture(g,moving,style,true,1);
    assert(still.some(cyan));
    assert.deepEqual(capture(g,{...moving,travelled:.75},style,true,3),still);
  }
});

test('Device Sweep and Cast have different poses as well as different warnings',()=>{
  const g=hall(),m={...device(g),yaw:Math.PI,aim:Math.PI};
  const sweep=capture(g,{...m,attack:'Sweep',duration:.58,wind:.29,casting:false});
  const cast=capture(g,{...m,attack:'Cast',duration:.84,wind:.42,casting:true});
  assert(sweep.some(v=>v.key==='attack'));
  assert(cast.some(v=>v.key==='aura'));
  // Compare the poses halfway through the windup, excluding warning sprites and tint.
  const pose=points=>points.filter(v=>!['attack','glare','aura'].includes(v.key)).map(v=>[v.x,v.y,v.h]);
  assert(sweep.some(cyan)&&cast.some(cyan));
  assert.notDeepEqual(pose(sweep),pose(cast));
});

test('Staff Elemental and Stone Lord keep the painted stone artwork, as does Painted Device',()=>{
  const g=hall();
  for(const key of ['earthElemental8','stoneLord','earthElemental12']){
    const m=g.mobs.find(o=>o.key===key);
    const art=capture(g,m,'Painted');
    assert.equal(art.filter(painted).length,6);
    assert(!art.some(cyan));
    if(key!=='earthElemental12'){
      for(const style of ['Hybrid','Prototype'])assert.deepEqual(capture(g,m,style),art);
    }
  }
});

test('Device remains are low and dark after settling, reduced motion and reload',()=>{
  const g=hall(),m=device(g),live=capture(g,m);
  m.hp=0;
  g.cleanup();
  function remains(){
    const body=g.corpses.find(o=>o.key==='earthElemental12');
    assert.equal(body.art,'stone');
    const points=capture(g,body,'Hybrid',false,g.time+1);
    grounded(points);
    assert(!points.some(cyan));
    assert(height(points)<height(live)*.6);
    assert.deepEqual(capture(g,body,'Hybrid',true,g.time),points);
    assert(capture(g,body,'Painted').some(painted));
    return points;
  }
  const settled=remains();
  g.s=JSON.parse(JSON.stringify(g.s));
  g.reload();
  assert.deepEqual(remains(),settled);
});

test('A falling Device stays clear of a crouching camera at melee clearance',()=>{
  const g=hall(),m=device(g);
  g.s.ix=m.ix;
  g.sneak=true;
  Object.assign(g.p,{x:m.x,y:m.y+.62,yaw:0,pitch:0});
  m.yaw=Math.PI;
  m.hp=0;
  g.cleanup();
  const body=g.corpses.find(o=>o.key===m.key);
  // The front clears the core. A diagonal approach also puts the fist in view.
  for(const yaw of [0,Math.PI/3]){
    const sn=Math.sin(yaw),cs=Math.cos(yaw);
    const eye={x:m.x-.62*sn,y:m.y+.62*cs,yaw,pitch:0};
    assert(g.world.free(eye.x,eye.y,.29));
    const depths=[];
    for(let frame=0;frame<=18;frame++){
      const points=capture(g,body,'Hybrid',false,body.fallenAt+frame/60,eye);
      const shell=points.filter(v=>['basalt','plain','gold','iron'].includes(v.key));
      assert(shell.length>36);
      depths.push(Math.min(...shell.map(v=>(v.x-eye.x)*sn-(v.y-eye.y)*cs)));
    }
    assert(Math.min(...depths)>=.105,'closest falling vertex at yaw '+yaw+': '+Math.min(...depths));
  }
});

test('Close Device sweep keeps its parry flash above the portrait controls',()=>{
  const g=hall();
  try{
    for(const [width,height] of [[390,844],[320,568]]){
      el.clientWidth=width;el.clientHeight=height;env.MacarView.resize();
      const m={...device(g),yaw:Math.PI,aim:Math.PI,attack:'Sweep',
        casting:false,wind:0,recovery:.46,hits:1,outcome:'parry'};
      const eye={x:m.x,y:m.y+1.5,yaw:0,pitch:-.155};
      const flash=capture(g,m,'Hybrid',false,1,eye).filter(v=>v.key==='aura');
      assert.equal(flash.length,6);
      const centre=axis=>flash.reduce((sum,v)=>sum+v[axis],0)/flash.length;
      const point=[centre('x'),centre('y'),centre('h')+g.area.z];
      const project=axis=>axis.reduce((sum,v,i)=>sum+v*(point[i]-camera.eye[i]),0);
      const depth=project(camera.forward);
      const x=.5+.5*camera.scale[0]*project(camera.right)/depth;
      const y=.5-.5*camera.scale[1]*project(camera.up)/depth;
      assert(depth>0&&x>.1&&x<.9&&y>.1&&y<.8,width+' impact at '+x+', '+y);
    }
  }finally{
    el.clientWidth=320;el.clientHeight=180;env.MacarView.resize();
  }
});
