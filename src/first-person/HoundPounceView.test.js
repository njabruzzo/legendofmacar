'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm');
const {fresh}=require('./Underworld.test');

// Capture the shared geometry before rasterization, as in PlateView.
const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){},
  drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
  fillRect(){},createRadialGradient(){return {addColorStop(){}};}};
const el={clientWidth:320,clientHeight:180,style:{},getContext:type=>type==='2d'?ctx:null};
let batches,camera;
const env={
  MacarMaul:{pose:require('./Maul').pose,draw(){}},
  document:{getElementById:()=>el,createElement:()=>el},
  MacarWorld:require('./Underworld'),
  MacarSoftware:()=>({soft:true,reset(){},draw(cam,stat,groups){camera=cam;batches=Object.fromEntries(groups.map(g=>[g.key,g.data]));}})
};
const load=name=>vm.runInNewContext(fs.readFileSync(require.resolve('./'+name),'utf8'),env);
load('SkinWolf');load('Creatures');load('Models');load('Stonework');
env.MacarStone.build=()=>({batches:[],shadows:[],lights:[],dressing:[]});
load('View');env.MacarView.prepare();

for(const style of ['Painted','Hybrid'])test(style+' hellhound flares on both sides only while winding up Pounce',async t=>{
  const g=fresh();
  for(let n=2;n<=9;n++){g.floor.lever=true;g.travel(n);}
  const m=g.mobs.find(e=>e.key==='hellHound');
  g.s.ix=m.ix;
  Object.assign(g.p,{x:m.x,y:m.y+1.94,yaw:0,pitch:-.28});

  function draw(foe=m,quiet=true){
    const dead=foe.fallenAt!=null;
    const view=Object.assign(Object.create(g),{items:[],mobs:dead?[]:[foe],corpses:dead?[foe]:[],
      shots:[],company:[]});
    env.MacarView.render(view,quiet,style);
    return batches;
  }
  function unlit(foe){
    const frame=draw(foe);
    for(const key of ['glare','flame'])assert.equal(frame[key],undefined,key+' on '+foe.key+' '+foe.attack);
  }
  unlit(m);
  m.cd=0;
  for(let i=0;i<90&&!m.wind;i++)g.think(m,1/60);
  assert.equal(m.attack,'Pounce');
  assert.equal(m.wind,.52);
  const floor=g.world.floorAt(m.x,m.y);
  function flares(wind,quiet){
    const frame=draw({...m,wind},quiet);
    assert.ok(frame[style==='Painted'?'hound':'pelt']);
    // Each card is six vertices of eight floats. The camera faces north.
    const {glare,flame}=frame;
    assert.equal(glare?.length,2*6*8);
    assert.equal(flame?.length,2*6*8);
    const sides=[];
    for(const i of [0,6*8]){
      const x=(glare[i]+glare[i+16])/2,z=(glare[i+2]+glare[i+18])/2;
      const side=Math.sign(x-m.x);
      sides.push(side);
      assert.ok(Math.abs(flame[i]-x)<.15*m.size,'flame starts inside its glow');
      assert.ok(flame[i+18]>flame[i+2]&&side*(flame[i+16]-flame[i])>0,'tip rises outward');
      assert.ok(z>floor+.4*m.size&&z<floor+1.1*m.size,'beside the upper body');
    }
    assert.deepEqual(sides.sort(),[-1,1]);
    return {glare:glare.slice(),flame:flame.slice()};
  }
  assert.deepEqual(flares(m.duration,true),flares(.16,true));
  const span=({glare})=>Math.abs(glare[48]-glare[0]);
  assert.ok(span(flares(m.duration,false))>span(flares(.16,false)),'embers draw inward');
  // Reduced motion suppresses the separate impact flash during recovery.
  for(const changed of [{wind:0,recovery:.46},{attack:'Sweep'},{casting:true},
    {key:'wolf',art:'wolf'},{hp:0},{hp:0,fallenAt:0}]){
    unlit({...m,...changed});
  }

  await t.test('both flare centres stay on screen at 1.65 m in portrait',t=>{
    const {clientWidth,clientHeight}=el;
    t.after(()=>{Object.assign(el,{clientWidth,clientHeight});env.MacarView.resize();});
    Object.assign(el,{clientWidth:390,clientHeight:844});
    env.MacarView.resize();
    g.p.y=m.y+1.65;
    const {glare}=draw(m,false);
    const {eye,right,up,forward,scale}=camera;
    assert.equal(glare.length,2*6*8);
    for(const i of [0,6*8]){
      const offset=eye.map((v,j)=>(glare[i+j]+glare[i+j+16])/2-v);
      const dot=axis=>offset.reduce((sum,v,j)=>sum+v*axis[j],0);
      const depth=dot(forward);
      assert.ok(depth>0);
      assert.ok(Math.abs(dot(right)*scale[0]/depth)<1,'within portrait width');
      assert.ok(Math.abs(dot(up)*scale[1]/depth)<1,'within portrait height');
    }
  });
});
