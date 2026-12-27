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
let batches;
const env={
  MacarMaul:{pose:require('./Maul').pose,draw(){}},
  document:{getElementById:()=>el,createElement:()=>el},
  MacarWorld:require('./Underworld'),
  MacarSoftware:()=>({soft:true,reset(){},draw(cam,stat,groups){batches=Object.fromEntries(groups.map(g=>[g.key,g.data]));}})
};
const load=name=>vm.runInNewContext(fs.readFileSync(require.resolve('./'+name),'utf8'),env);
load('Models');load('Stonework');
env.MacarStone.build=()=>({batches:[],shadows:[],lights:[],dressing:[]});
load('View');env.MacarView.prepare();

// Keep the actual Chimney encounter, but isolate the beetle from other lights.
function draw(g,m,quiet=true){
  const dead=m.fallenAt!=null;
  const view=Object.assign(Object.create(g),{items:[],mobs:dead?[]:[m],corpses:dead?[m]:[],
    shots:[],company:[]});
  env.MacarView.render(view,quiet,'Painted');
  return batches;
}

test('Fire Beetle pounce lights the painted upper glands through recoil and release',()=>{
  const g=fresh(),m=g.mobs.find(e=>e.key==='beetle');
  g.s.ix=m.ix;
  Object.assign(g.p,{x:m.x-1.38,y:m.y,yaw:Math.PI/2,pitch:-.3828});
  assert.equal(draw(g,m).glare,undefined);
  m.cd=0;
  for(let i=0;i<90&&!m.wind;i++)g.think(m,1/60);
  assert.equal(m.attack,'Pounce');
  assert.equal(m.wind,.52);
  const steady=draw(g,m).glare;
  assert.ok(steady?.length);
  for(const wind of [.52,.20,.01]){
    m.wind=wind;
    assert.deepEqual(draw(g,m).glare,steady);
    const {beetle,glare}=draw(g,m,false);
    // Compare the midpoint of opposite corners with the moving painting.
    // Each vertex has eight floats. The camera faces east, so Y is across.
    const sockets=new Set();
    for(let i=0;i<glare.length;i+=6*8){
      const y=(glare[i+1]+glare[i+17])/2,z=(glare[i+2]+glare[i+18])/2;
      const up=(z-beetle[2])/(beetle[18]-beetle[2]);
      const left=beetle[1]+up*(beetle[17]-beetle[9]);
      const x=Math.round(363*(y-left)/(beetle[9]-beetle[1]));
      sockets.add(x+','+Math.round(353*(1-up)));
      assert.ok(glare[i]<beetle[0]);
    }
    assert.deepEqual(sockets,new Set(['121,60','237,61']));
  }
  for(const changed of [{wind:0,recovery:.46},{attack:'Sweep'},{casting:true},
    {key:'beetleBoring'},{key:'centipede',art:'centipede'},{art:'rat'},
    {hp:0},{hp:0,fallenAt:0}]){
    assert.equal(draw(g,{...m,...changed}).glare,undefined,JSON.stringify(changed));
  }
});
