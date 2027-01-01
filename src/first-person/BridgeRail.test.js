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

for(const deferred of [false,true])test('Oak grain keeps its scale up the sloped Lantern Bridge rails, deferred='+deferred,()=>{
  const game=new MacarWorld.Expedition(book,null,()=>.7);
  const ix=game.rooms.findIndex(r=>r.id==='burial'),a=game.world.areas[ix];
  const other=a.exits[0],b=game.world.areas[other];
  assert.equal(game.rooms[other].id,'north-cut');
  assert.notEqual(a.z,b.z);
  const scene=MacarStone.build(game,deferred);
  const batches=deferred?scene.visible(new Set([other])):scene.batches;
  const {data:v}=batches.find(batch=>batch.ix===ix&&batch.other===other&&batch.key==='oak');
  const run=MacarWorld.stride-a.size-b.size,rise=b.z-a.z;
  const close=(x,y)=>Math.abs(x-y)<1e-4;
  const span=(i,j)=>Math.hypot(v[i+3]-v[j+3],v[i+4]-v[j+4]);
  let scale;
  for(const side of [-1,1])for(const edge of [MacarWorld.gap-.078,MacarWorld.gap+.1]){
    for(const height of [.08,.87]){
      let covered=0,first,last;
      // Only vertical oak faces. The bottom of each beam shares its low edge.
      for(let i=0;i<v.length;i+=48){
        const j=i+8,k=j+8;
        if(![i,j,k].every(p=>close(v[p]-a.x,side*edge)))continue;
        const along=a.y-v[i+1]-a.size;
        if(!close(v[i+2],a.z+rise*along/run+height))continue;
        const length=v[i+1]-v[j+1],climb=v[j+2]-v[i+2];
        assert.ok(length>0&&close(climb,rise*length/run));
        assert.ok(close(v[k+2]-v[j+2],.19));
        assert.ok(close(v[i+3],v[j+3])&&close(v[j+4],v[k+4]),"Grain follows the length of the rail");
        const density=span(i,j)/Math.hypot(length,climb);
        assert.ok(density>0&&close(density,span(j,k)/.19),'Oak stretches across the rail');
        if(scale===undefined)scale=density;
        assert.ok(close(scale,density),'Both rails use the same grain scale');
        if(close(along,0))first=v[i+4];
        if(close(along+length,run))last=v[j+4];
        covered+=length;
      }
      assert.ok(close((first+last)/2,1.5),'Carving centred on the lamp post');
      assert.ok(close((last-first)*2,Math.round((last-first)*2)),'No partial studs at the ends');
      assert.ok(close(covered,run),'Each oak face spans the full bridge');
    }
  }
});
