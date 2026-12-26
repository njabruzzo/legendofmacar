'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
const book=require('../campaign/maps/campaign-levels.json');
const g=new MacarWorld.Expedition(book,null,()=>.6);

// Observe the actual static batches passed to either rasterizer. With an
// unchanged camera only the seal and lid should disappear from the cached scene.
const ctx={createImageData:()=>({data:[]}),putImageData(){},drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
  fillRect(){},createRadialGradient(){return {addColorStop(){}};}};
const el={clientWidth:320,clientHeight:180,style:{},getContext:type=>type==='2d'?ctx:null};
let groups;
const env={
  MacarWorld,MacarStone,MacarModels,
  MacarMaul:{pose:require('./Maul').pose,draw(){}},
  document:{getElementById:()=>el,createElement:()=>el},
  MacarSoftware:()=>({soft:true,reset(){},draw(cam,stat){groups=stat;}})
};
require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('./View'),'utf8'),env);
env.MacarView.prepare();
function room(game){
  env.MacarView.render(game,true,'Painted');
  return groups.filter(b=>b.ix===0);
}
const fresh=room(g);
const seals=fresh.filter(b=>b.seal);
assert.equal(seals.map(b=>b.key).sort().join(','),'gold,oak','One seal and one lid batch per room');
const casks=g.area.props.filter(item=>item.name==='Barrel');
assert.equal(casks.length,2);
const data=seals.find(b=>b.key==='gold').data;
const lids=seals.find(b=>b.key==='oak').data;
const lidStride=6*3*8;
assert.equal(lids.length,casks.length*lidStride);
for(const [index,cask] of casks.entries()){
  for(let i=index*lidStride;i<(index+1)*lidStride;i+=8){
    assert(Math.abs((lids[i+2]-g.area.z)/cask.h-3826/4096)<1e-5);
    assert(Math.abs(Math.hypot(lids[i]-cask.x,lids[i+1]-cask.y)/cask.h-1073/4096)<.001);
  }
}
assert(data.every(Number.isFinite)&&data.length);
const stride=8*6*8; // Eight staves, six vertices per quad, eight values per vertex.
assert.equal(data.length,casks.length*stride);
for(const [index,cask] of casks.entries()){
  for(let i=index*stride;i<(index+1)*stride;i+=8){
    const x=(data[i]-cask.x)/cask.h,y=(data[i+1]-cask.y)/cask.h,z=(data[i+2]-g.area.z)/cask.h;
    assert(z>.73&&z<1,'Between the iron hoop and rim');
    const radius=Math.hypot(x,y);
    // Stave bevels project .402 along X and .024 along Y above the hoop.
    const wood=.402+.024*Math.tan(Math.PI/8)-.24*(z-.73);
    assert(radius>wood&&radius<wood+.02,'Seal must clear the wood without floating');
  }
}
g.search();
const spent=room(g),base=fresh.filter(b=>!b.seal);
assert.equal(spent.length,base.length);
assert(spent.every((b,i)=>b===base[i]),'Keep masonry and barrels in their existing GPU buffers');
const loaded=new MacarWorld.Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.6);
assert(!room(loaded).some(b=>b.seal),'Spent barrels stay unmarked after reload');

// A spent cask has eight inward-facing staves and a recessed floor.
// Keep the source barrel intact for other consumers.
function oak(name){
  const batch=MacarStone.batches();
  batch.model(name,{x:0,y:0},0,1);
  return batch.finish().find(b=>b.key==='oak').data;
}
const opened=oak('Barrel_open'),original=oak('Barrel');
assert.equal(opened.length,original.length+16*3*8);
let floor=0,walls=0;
for(let i=0;i<opened.length;i+=24){
  const heights=[opened[i+2],opened[i+10],opened[i+18]];
  assert(!heights.every(z=>z===3826/4096),'No closed lid under the removable one');
  if(heights.every(z=>z===512/4096))floor++;
  else if(heights.every(z=>z===512/4096||z===3826/4096))walls++;
}
assert.equal(floor,6);
assert.equal(walls,16);
