'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm');
const boot=require('./PlayHarness');
require('./Adventure.test');
const world=require('./Underworld'),maul=require('./Maul');

function viewport(width,height){
  let frame;
  const ctx={createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},
    putImageData(){},drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
    fillRect(){},createRadialGradient(){return {addColorStop(){}};}};
  const canvas=()=>({clientWidth:width,clientHeight:height,style:{},getContext:type=>type==='2d'?ctx:null});
  const elements={};
  const env={
    document:{getElementById:id=>elements[id]??=canvas(),createElement:canvas},
    MacarWorld:world,MacarMaul:{...maul,draw(){}},
    MacarSoftware:()=>({soft:true,reset(){},draw(camera,geo,live){frame={camera,live};}})
  };
  const load=name=>vm.runInNewContext(fs.readFileSync(require.resolve('./'+name),'utf8'),env);
  load('Models');load('Stonework');load('Figures');
  env.MacarStone.build=()=>({batches:[],shadows:[],lights:[],dressing:[]});
  load('View');env.MacarView.prepare();
  return g=>{
    env.MacarView.render(g,true);
    return frame;
  };
}

function checkScale(camera,w,h,expected){
  const [fx,fy]=camera.scale;
  assert(Math.abs(fx-expected)<1e-9,'Horizontal scale '+fx+' expected '+expected);
  assert(Math.abs(fx*w-fy*h)<1e-8,'Keep the figures in proportion');
}

// Keep the short portrait silhouettes between the arrival story and Awaken.
for(const [w,h,top=0,bottom=h] of [[390,844],[320,800],[320,568],[360,568,236,305],[430,568,229,308]]){
  test('The fresh entrance frames all four brothers at '+w+'×'+h,async()=>{
    const {game:g}=await boot({coarse:true});
    const render=viewport(w,h),{camera,live}=render(g);
    const bodies=live.filter(part=>part.settled);
    for(const key of ['pordoom','fendur','orbo','talpor'])assert(bodies.some(part=>part.key===key));
    // Project every vertex, including the separate mantle batches.
    for(const {key,data} of bodies){
      for(let i=0;i<data.length;i+=8){
        const dot=axis=>axis.reduce((sum,v,k)=>sum+v*(data[i+k]-camera.eye[k]),0);
        const depth=dot(camera.forward);
        assert(depth>0&&Math.abs(camera.scale[0]*dot(camera.right))<=depth,key+' outside the frame');
        const y=h/2*(1-camera.scale[1]*dot(camera.up)/depth);
        assert(y>=top&&y<=bottom,key+' outside the clear band at '+y);
      }
    }
    const normal=.88*h/w,opening=Math.min(1.2,normal);
    checkScale(camera,w,h,opening);
    const saved=JSON.stringify(g.s);
    assert.equal(g.nearby().act,'pordoom');
    g.pace=1.5;
    checkScale(render(g).camera,w,h,(normal+opening)/2);
    g.pace=3;
    checkScale(render(g).camera,w,h,normal);
    const {game:resume}=await boot({coarse:true,localStorage:{
      getItem:key=>key==='legendofmacar.underworld.book1.v2'?saved:null,setItem(){}
    }});
    assert(!resume.openingView);
    checkScale(render(resume).camera,w,h,normal);
  });
}

test('Landscape keeps the usual horizontal scale at the entrance',async()=>{
  const {game:g}=await boot();
  checkScale(viewport(1280,720)(g).camera,1280,720,.93);
});

for(const sneak of [false,true])test('Rear entrance clears the four brothers and preserves aim, crouched='+sneak,async()=>{
  const {game:g,listeners}=await boot({coarse:true,localStorage:{
    getItem:k=>k.endsWith('.options')?'{"behindMacar":true}':null,setItem(){}
  }});
  g.sneak=sneak;
  const render=viewport(320,800),saved=JSON.stringify(g.s);
  const toggle=()=>listeners.keydown({key:'o',preventDefault(){}});
  assert(g.behindMacar);
  const {camera,live}=render(g);
  checkScale(camera,320,800,2);
  const boom=g.behindCamera();
  assert(Math.abs(camera.eye[2]-boom.z-.65)<1e-8);
  const bodies=live.filter(o=>o.settled&&["pordoom","fendur","orbo","talpor"].includes(o.key));
  assert.equal(new Set(bodies.map(o=>o.key)).size,4);
  for(const {key,data} of bodies)for(let i=0;i<data.length;i+=8){
    const dot=axis=>axis.reduce((sum,v,k)=>sum+v*(data[i+k]-camera.eye[k]),0);
    const depth=dot(camera.forward);
    assert(depth>0&&Math.abs(camera.scale[0]*dot(camera.right))<=depth,key+' outside the frame');
    assert(Math.abs(camera.scale[1]*dot(camera.up))<=depth);
  }
  toggle();
  checkScale(render(g).camera,320,800,1.2);
  assert.equal(g.nearby().act,'pordoom');
  toggle();
  assert.equal(JSON.stringify(g.s),saved);
  let previous=1,wasRear=true;
  for(let i=0;i<=35;i++){
    g.p.pitch=-i/100;
    const {eye,forward}=render(g).camera;
    const isRear=eye[1]>g.p.y;
    if(wasRear===isRear)assert(forward[2]<previous,'Downward look must not reverse');
    else assert(wasRear&&i>=27&&i<=30,'Fall back once before the helmet covers the target');
    wasRear=isRear;
    previous=forward[2];
    const depth=3.5+eye[1]-g.p.y;
    assert(Math.abs(eye[2]-depth*forward[2]/forward[1]-g.eyeZ-3.5*Math.tan(g.p.pitch))<1e-6);
  }
  assert(!wasRear);
  g.p.pitch=0;
  for(const pace of [1.5,3]){
    g.pace=pace;
    const frame=render(g).camera;
    assert(Math.abs(frame.eye[2]-boom.z-.65*(1-pace/3))<1e-8);
    checkScale(frame,320,800,2+.2*pace/3);
  }
});

test('A saved untouched entrance keeps the rear frame without tilting first person',async()=>{
  const id='legendofmacar.underworld.book1.v2',render=viewport(320,800);
  const start=save=>boot({coarse:true,localStorage:{
    getItem:key=>key===id?save:key===id+'.options'?'{"behindMacar":true}':null,setItem(){}
  }});
  const {game:fresh}=await start(null);
  const saved=JSON.stringify(fresh.s),opening=render(fresh).camera;
  const {game:g,listeners}=await start(saved);
  assert(g.behindMacar);
  const rear=render(g).camera;
  for(const key of ['eye','forward','scale'])assert.deepEqual(rear[key],opening[key]);
  listeners.keydown({key:'o',preventDefault(){}});
  assert(!g.behindMacar);
  const first=render(g).camera;
  assert.equal(first.forward[2],0);
  checkScale(first,320,800,2.2);
  for(const change of [{yaw:.1},{pitch:.1},{y:fresh.p.y-.25}]){
    const state=JSON.parse(saved);
    Object.assign(state.eye,change);
    const {game:resume}=await start(JSON.stringify(state));
    assert(resume.behindMacar);
    for(const key of ['x','y','yaw','pitch'])assert.equal(resume.p[key],state.eye[key]);
    const camera=render(resume).camera;
    assert.equal(camera.eye[2],resume.behindCamera().z);
    checkScale(camera,320,800,2.2);
  }
  // Neither a repaired legacy pose nor a later return is a new arrival.
  for(const progress of [{eye:{x:fresh.p.x,y:fresh.p.y}},{days:2},{log:['An expedition in progress.']}]){
    const state=Object.assign(JSON.parse(saved),progress);
    const {game:resume}=await start(JSON.stringify(state));
    assert(resume.behindMacar&&!resume.openingView);
    checkScale(render(resume).camera,320,800,2.2);
  }
});
