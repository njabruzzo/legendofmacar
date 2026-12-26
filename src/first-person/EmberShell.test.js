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
let batches;
const env={
  MacarCreatures:{clips:{}},MacarMaul:{pose:require('./Maul').pose,draw(){}},
  document:{getElementById:()=>el,createElement:()=>el},
  MacarWorld:require('./Underworld'),
  MacarSoftware:()=>({soft:true,reset(){},draw(cam,stat,groups){batches=Object.fromEntries(groups.map(g=>[g.key,g.data]));}})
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

function capture(g,m,style='Hybrid',quiet=false,time=1,distance=3){
  const dead=m.fallenAt!=null;
  const a=g.world.cell(m.x,m.y);
  g.s.ix=a.ix;
  Object.assign(g.p,{x:m.x,y:m.y+distance,yaw:0,pitch:-.16});
  const view=Object.assign(Object.create(g),{items:[],mobs:dead?[]:[m],corpses:dead?[m]:[],
    shots:[],company:[],time,bob:0,pace:0});
  env.MacarView.render(view,quiet,style);
  const vertices=[];
  for(const [key,data] of Object.entries(batches)){
    if(key==='shade')continue;
    for(let i=0;i<data.length;i+=8){
      const [x,y,z,,,red,green,blue]=data.slice(i,i+8);
      assert([x,y,z,red,green,blue].every(Number.isFinite),key);
      if(Math.hypot(x-m.x,y-m.y)<1.6)vertices.push({key,x,y,h:z-a.z,red,green,blue});
    }
  }
  return vertices;
}

const painted=v=>v.key==='hulk';
const amber=v=>v.key==='plain'&&v.red>1.3&&v.red>v.green&&v.green>v.blue;
const height=points=>Math.max(...points.map(v=>v.h));

test('Both Floor VII Xorns have a grounded shell and amber eyes in 3D modes',()=>{
  const g=hall();
  const foes=g.mobs.filter(m=>m.key==='xorn');
  assert.equal(foes.length,2);
  for(const m of foes){
    assert.equal(m.art,'hulk');
    for(const style of ['Hybrid','Prototype']){
      const live=capture(g,m,style);
      assert(!live.some(painted));
      assert(live.some(amber));
      assert(live.length>36);
      assert(Math.min(...live.map(v=>v.h))>=-.001);
      assert(height(live)>m.size*.56);
      const still=capture(g,m,style,true,1);
      assert(still.some(amber));
      assert.deepEqual(capture(g,m,style,true,3),still);
    }
  }
});

test('Painted Xorns and Umber Hulks retain their hulk artwork',()=>{
  const g=hall();
  const xorn=g.mobs.find(m=>m.key==='xorn');
  const hulk=g.mobs.find(m=>m.key==='umberhulk');
  for(const style of ['Painted','Hybrid','Prototype']){
    for(const m of [hulk,...(style==='Painted'?[xorn]:[])]){
      const points=capture(g,m,style);
      assert.equal(points.filter(painted).length,6);
      assert(!points.some(amber));
    }
  }
});

test('A fallen Xorn settles with dark eyes and stays settled on reload',()=>{
  const g=hall(),m=g.mobs.find(o=>o.key==='xorn'&&o.ix===4);
  const live=capture(g,m);
  m.hp=0;
  g.cleanup();
  function remains(){
    const body=g.corpses.find(o=>o.key==='xorn');
    assert.equal(body.art,'hulk');
    const points=capture(g,body,'Hybrid',false,g.time+1);
    assert(points.length>36&&!points.some(painted)&&!points.some(amber));
    assert(height(points)<height(live));
    assert(Math.min(...points.map(v=>v.h))>=-.001);
    assert.deepEqual(capture(g,body,'Hybrid',true,g.time),points);
    assert(capture(g,body,'Painted').some(painted));
    return points;
  }
  const settled=remains();
  g.s=JSON.parse(JSON.stringify(g.s));
  g.reload();
  assert.deepEqual(remains(),settled);
});

test('A crouching player at melee clearance stays outside the Xorn through a sweep',()=>{
  const g=hall(),m=g.mobs.find(o=>o.key==='xorn'&&o.ix===4);
  g.sneak=true;
  const depths=[{}, {attack:'Sweep',recovery:.46,hits:1}].map(state=>{
    const points=capture(g,{...m,yaw:Math.PI,...state},'Hybrid',false,1,.62);
    // Ignore the separate swing arc and impact flare.
    const body=points.filter(v=>['basalt','iron','plain','gold'].includes(v.key));
    assert(body.some(amber));
    return Math.min(...body.map(v=>g.p.y-v.y));
  });
  assert(depths.every(d=>d>=.105),'idle and strike depths: '+depths.join(', '));
});
