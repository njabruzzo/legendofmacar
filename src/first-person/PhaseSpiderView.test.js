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

// Keep the actual Phase Den encounter, but isolate the spider from other lights.
function draw(g,m,quiet=true){
  const dead=m.fallenAt!=null;
  const view=Object.assign(Object.create(g),{items:[],mobs:dead?[]:[m],corpses:dead?[m]:[],
    shots:[],company:[]});
  env.MacarView.render(view,quiet,'Painted');
  return batches;
}

test('Phase Den lights only the two painted leg crystals during Venom Pounce',()=>{
  const g=fresh();
  for(const n of [2,3]){g.floor.lever=true;g.travel(n);}
  const m=g.mobs.find(e=>e.key==='phasespider');
  g.s.ix=m.ix;
  assert.equal(g.rooms[m.ix].name,'Phase Den');
  Object.assign(g.p,{x:m.x,y:m.y+1.94,yaw:0,pitch:-.279});
  assert.equal(draw(g,m).glare,undefined);
  m.cd=0;
  for(let i=0;i<90&&!m.wind;i++)g.think(m,1/60);
  assert.equal(m.attack,'Pounce');
  assert.equal(m.wind,.52);
  const steady=draw(g,m).glare;
  assert.equal(steady.length,4*6*8);
  for(const wind of [.45,.24]){
    m.wind=wind;
    assert.deepEqual(draw(g,m).glare,steady);
    const {amethyst:art,glare}=draw(g,m,false);
    // Project each light's centre back onto the moving 442 × 444 painting.
    // The camera faces north. Each quad has six vertices of eight floats.
    const crystals=[];
    for(let i=0;i<glare.length;i+=6*8){
      const x=(glare[i]+glare[i+16])/2,z=(glare[i+2]+glare[i+18])/2;
      const up=(z-art[2])/(art[18]-art[2]);
      const left=art[0]+up*(art[16]-art[8]);
      crystals.push([Math.round(442*(x-left)/(art[8]-art[0])),Math.round(444*(1-up))]);
      assert.ok(glare[i+1]>art[1]);
    }
    assert.deepEqual(crystals,[[118,195],[118,195],[329,198],[329,198]]);
  }
  for(const changed of [{wind:0,recovery:.46},{attack:'Sweep'},{casting:true},
    {key:'spider'},{art:'spider'},{hp:0},{hp:0,fallenAt:0}]){
    assert.equal(draw(g,{...m,...changed}).glare,undefined,JSON.stringify(changed));
  }
});
