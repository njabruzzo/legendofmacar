'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
require('../campaign/CampaignTable');
require('../campaign/ExitRules');
for(let n=2;n<=10;n++)require('../campaign/L'+n);
require('../crafting/CraftingEngine');
global.Chambers=require('./Chambers');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
const book=require('../campaign/maps/campaign-levels.json');

// Looking north and up, cast parallel rays from the centre of the opening
// and 4 cm to either side. Interpolate depth in the projected triangle.
function firstHit(data,x,y,z,pitch){
  const c=Math.cos(pitch),s=Math.sin(pitch);
  const up=i=>(data[i+1]-y)*s+(data[i+2]-z)*c;
  const depth=i=>(y-data[i+1])*c+(data[i+2]-z)*s;
  let nearest=Infinity;
  for(let i=0;i<data.length;i+=24){
    const a=data[i+8]-data[i],b=data[i+16]-data[i];
    const d=up(i+8)-up(i),e=up(i+16)-up(i),det=a*e-b*d;
    if(Math.abs(det)<1e-10)continue;
    const u=((x-data[i])*e+b*up(i))/det,v=((data[i]-x)*d-a*up(i))/det;
    if(u< -1e-6||v< -1e-6||u+v>1.000001)continue;
    const t=(1-u-v)*depth(i)+u*depth(i+8)+v*depth(i+16);
    if(t>0)nearest=Math.min(nearest,t);
  }
  return nearest;
}

for(const deferred of [false,true])test('Cave-In stalactite has a solid tip, deferred='+deferred,()=>{
  const game=new MacarWorld.Expedition(book,null,()=>.7);
  const x=33.1190197441,y=52.1344869609,ix=1,z=game.world.areas[ix].z+1.46;
  assert(game.world.free(x,y,.29));
  const scene=MacarStone.build(game,deferred);
  const groups=deferred?scene.visible(new Set([ix])):scene.batches;
  const {data}=groups.find(b=>b.ix===ix&&b.other===undefined&&b.key==='basalt');
  const hits=[-.04,0,.04].map(dx=>firstHit(data,x+dx,y,z,1.05));
  assert(hits.every(t=>t>2&&t<2.15),'Expected three hits on the same tip, got '+hits.join(', '));

  // The cap must meet the sides with opposite edge directions. The six
  // corners are within 4 cm of the centre hit, far below the shoulder.
  const cy=y-hits[1]*Math.cos(1.05),cz=z+hits[1]*Math.sin(1.05);
  const corner=i=>Math.hypot(data[i]-x,data[i+1]-cy,data[i+2]-cz)<.04;
  const edges=new Map();
  for(let i=0;i<data.length;i+=24){
    for(let j=0;j<3;j++){
      const a=i+j*8,b=i+(j+1)%3*8;
      if(!corner(a)||!corner(b))continue;
      const key=k=>data.subarray(k,k+3).join(',');
      const directed=key(a)+'>'+key(b);
      edges.set(directed,(edges.get(directed)||0)+1);
    }
  }
  assert(edges.size>=12);
  for(const [edge,count] of edges){
    assert.equal(count,1,'Duplicate edge '+edge);
    assert(edges.has(edge.split('>').reverse().join('>')),'Open edge '+edge);
  }
});
