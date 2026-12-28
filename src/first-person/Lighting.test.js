'use strict';
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');
require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');
global.Chambers=require('./Chambers');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
require('./Software');

const game=new MacarWorld.Expedition(require('../campaign/maps/campaign-levels.json'),null,()=>.7);
const mesh=MacarStone.build(game);
const opening=mesh.batches.filter(o=>o.ix===0&&o.other==null);

// Check the upper rubble at each grave. Keep cold reflected light near
// the blue inlay and warm torchlight along the outer edge of the slide.
{
  const basalt=opening.find(b=>b.key==='basalt').data;
  assert.equal(game.kinRemains.length,4);
  for(const body of game.kinRemains){
    let red=0,blue=0,count=0;
    for(let i=0;i<basalt.length;i+=8){
      if(basalt[i+2]<body.z+.2||Math.hypot(basalt[i]-body.x,basalt[i+1]-body.y)>.9)continue;
      red+=basalt[i+5];
      blue+=basalt[i+7];
      count++;
    }
    assert(count>0&&red>blue*.8,body.art+' rubble needs warm reflected light');
    assert(red<count*2.4&&blue<count*2.4,body.art+' rubble should not outshine the armor');
    if(Math.abs(body.x-game.area.x)<1)assert(blue>red,'Keep a cool edge beside the inlay');
  }
}

let warm=0,cold=0;
for(const {data:v} of opening){
  assert(v.every(Number.isFinite));
  for(let i=0;i<v.length;i+=8){
    const r=v[i+5],b=v[i+7];
    if(r>1&&r>b*1.3)warm++;
    if(b>1&&b>r*1.3)cold++;
  }
}
assert(warm>100&&cold>100,'Both warm bounce and cold fill must reach the opening hall');

// A legal save may be .28 m from a wall. The software camera clips at
// .09 m, so leave at least .10 m of air between the eye and the fittings.
// Read the shared level geometry to cover both rendering paths.
{
  const room=opening;
  const start=mesh.lights.find(l=>l.h===.96&&Math.abs(l.y-62.4)<.001&&Math.abs(l.x-37.85)<1);
  assert(start&&start.x>=37.85-.191);
  for(const [key,h] of [['iron',1.17],['gold',1.65]]){
    const {data}=room.find(b=>b.key===key);
    const front=[];
    for(let i=0;i<data.length;i+=8){
      if(Math.abs(data[i]-start.x)<.25&&Math.abs(data[i+2]-h)<.001&&Math.abs(data[i+1]-start.y)<.23)front.push(data[i]);
    }
    assert(front.length&&Math.min(...front)>=37.85-.181,key+' mounting clears the camera');
  }
  const corridors=mesh.batches.filter(b=>b.other!=null&&b.key==='iron');
  assert(corridors.length);
  for(const {ix,other,data} of corridors){
    const a=game.world.areas[ix],b=game.world.areas[other];
    const alongX=a.y===b.y;
    for(let i=0;i<data.length;i+=8){
      const height=data[i+2]-(a.z+b.z)/2;
      if(height<1.39||height>1.67)continue;
      const side=alongX?data[i+1]-a.y:data[i]-a.x;
      assert(Math.abs(side)>MacarWorld.gap-.181,'Passage fittings clear the camera');
    }
  }
}

// A two-colour surface spans the screen. Interpolation must survive the
// CPU path and every pixel outside it must match the clearing colour.
let image;
const ctx={
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  putImageData:frame=>{image=frame.data;},
  getImageData:()=>({data:new Uint8ClampedArray([150,150,150,255])})
};
const canvas={width:32,height:32,getContext:()=>ctx};
const renderer=MacarSoftware(canvas,()=>({c:{...canvas,width:1,height:1},kind:0,tile:false}));
const q=MacarStone.batches();
q.quad('test',[-1,2,-1],[1,2,-1],[1,2,1],[-1,2,1],[1,.5,.1]);
const scene=q.finish();
for(let i=0;i<scene[0].data.length;i+=8){
  if(scene[0].data[i]>0)scene[0].data.set([.1,.5,1],i+5);
}
renderer.draw({eye:[0,0,0],forward:[0,1,0],right:[1,0,0],up:[0,0,1],scale:[1,1],mist:[.1,.2,.3]},scene,[]);
assert.deepEqual(Array.from(image.slice(0,4)),[26,51,76,255]);
const sample=x=>image.slice(4*(16*32+x),4*(16*32+x+1));
assert(sample(11)[0]>sample(11)[2]&&sample(21)[0]<sample(21)[2]);
assert(Math.abs(sample(16)[0]-sample(16)[2])<2);
console.log('Hall bounce, finite meshes, software colour interpolation and fog clear passed.');

// Boss and escort need a clear approach past the braziers. Keep the
// narrower nonboss vaults in their original arrangement.
for(const [floor,id] of [[2,'king-hall'],[6,'ember-hall'],[9,'dragon-lair'],[10,'throne-room']]){
  for(let n=game.s.n+1;n<=floor;n++){game.floor.lever=true;game.travel(n);}
  game.reload();
  const hall=game.world.areas[game.rooms.find(r=>r.id===id).ix];
  const pair=game.mobs.filter(m=>m.ix===hall.ix);
  assert.equal(pair.length,2);
  const braziers=hall.props.filter(p=>p.brazier);
  assert.equal(braziers.length,2);
  const geometry=MacarStone.build(game);
  const rim=geometry.batches.find(b=>b.ix===hall.ix&&b.other==null&&b.key==='gold').data;
  for(const b of braziers){
    assert(!game.world.free(b.x,b.y));
    assert(geometry.lights.some(l=>l.ice===(hall.scene==='throne')&&l.x===b.x&&l.y===b.y&&l.z===hall.z+1.8&&l.h===1.34));
    assert(geometry.shadows.some(s=>s.x===b.x&&s.y===b.y));
    assert(Math.max(Math.abs(b.x-hall.x),Math.abs(b.y-hall.y))+.5<hall.size);
    assert(hall.posts.every(p=>Math.max(Math.abs(b.x-p.x),Math.abs(b.y-p.y))>.5+p.r));
    for(const dx of [-.5,.5])for(const dy of [-.5,.5]){
      assert(rim.some((v,i)=>i%8===0&&Math.abs(v-b.x-dx)<1e-5&&
        Math.abs(rim[i+1]-b.y-dy)<1e-5&&Math.abs(rim[i+2]-hall.z-1.32)<1e-5),'Gold rim follows collider');
    }
  }
  const bones=hall.props.find(p=>p.name==='Bones'),pile=MacarStone.batches();
  pile.model(bones.name,bones,hall.z,bones.h,bones.angle);
  for(const {data} of pile.finish())for(let i=0;i<data.length;i+=8){
    assert(braziers.every(b=>Math.max(Math.abs(data[i]-b.x),Math.abs(data[i+1]-b.y))>b.r),'Bones clear the stone bases');
  }
  for(const m of pair){
    for(const d of [4,3.1,2.74,2.52])assert(game.world.free(m.x,m.y+d),'Playable approach');
    for(const dx of [-.9,0,.9])assert(game.world.clear({x:m.x,y:m.y+4},{x:m.x+dx,y:m.y}),'Unobstructed silhouette');
  }
  for(const a of game.world.areas.filter(a=>!a.boss&&['vault','forge','throne'].includes(a.scene))){
    assert.deepEqual(a.props.filter(p=>p.brazier).map(p=>p.x),[a.x-2.16,a.x+2.16]);
  }
}
// A rejected triangle must not fetch shading attributes. The next triangle
// intersects the near plane, so it still needs all three sets of UVs and tints.
{
  const camera={eye:[0,0,0],forward:[0,1,0],right:[1,0,0],up:[0,0,1],scale:[1,1],mist:[0,0,0]};
  const clipped=[0,.03,.08,.5,0,1,0,0, -1,2,-1,0,1,0,1,0, 1,2,-1,1,1,0,0,1];
  const hidden=clipped.slice();
  for(let i=0;i<24;i+=8)hidden[i]+=12;
  let reads=0;
  for(let i=0;i<24;i++)if(i%8>=3)Object.defineProperty(hidden,i,{get(){reads++;return 0;}});
  renderer.draw(camera,[{key:'test',data:hidden},{key:'test',data:clipped}],[]);
  assert.equal(reads,0,'Frustum rejection needs positions only');
  assert.deepEqual([...sample(16)],[160,6,6,255],'Retain the near vertex tint and opaque alpha');
  assert(sample(12)[1]>sample(12)[2]&&sample(20)[1]<sample(20)[2],'Preserve clipped colour gradient');
}
