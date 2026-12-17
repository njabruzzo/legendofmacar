'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
const book=require('../campaign/maps/campaign-levels.json');
const g=new MacarWorld.Expedition(book,null,()=>.6);

// Observe the actual static batches passed to either rasterizer. With an
// unchanged camera only the seal should disappear from the cached scene.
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
assert.equal(seals.length,1,'One seal marks the pair of barrels');
const cask=g.area.props.find(item=>item.name==='Barrel');
const data=seals[0].data;
assert(data.every(Number.isFinite)&&data.length);
for(let i=0;i<data.length;i+=8){
  const x=(data[i]-cask.x)/cask.h,y=(data[i+1]-cask.y)/cask.h,z=(data[i+2]-g.area.z)/cask.h;
  assert(z>.73&&z<1,'Between the iron hoop and rim');
  const radius=Math.hypot(x,y);
  // Stave bevels project .402 along X and .024 along Y above the hoop.
  const wood=.402+.024*Math.tan(Math.PI/8)-.24*(z-.73);
  assert(radius>wood&&radius<wood+.02,'Seal must clear the wood without floating');
}
g.search();
const spent=room(g),base=fresh.filter(b=>!b.seal);
assert.equal(spent.length,base.length);
assert(spent.every((b,i)=>b===base[i]),'Keep masonry and barrels in their existing GPU buffers');
const loaded=new MacarWorld.Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.6);
assert(!room(loaded).some(b=>b.seal),'Spent barrels stay unmarked after reload');
