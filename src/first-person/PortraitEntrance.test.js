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

for(const [w,h] of [[390,844],[320,800],[320,568]]){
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
      }
    }
    checkScale(camera,w,h,1.2);
    const saved=JSON.stringify(g.s);
    assert.equal(g.nearby().act,'pordoom');
    const normal=.88*h/w;
    g.pace=1.5;
    checkScale(render(g).camera,w,h,(normal+1.2)/2);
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
