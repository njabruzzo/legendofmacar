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

for(const deferred of [false,true])test('Lantern Bridge shaft grain crosses the sloping ledges, deferred='+deferred,()=>{
  const game=new MacarWorld.Expedition(book,null,()=>.7);
  const ix=game.rooms.findIndex(r=>r.id==='burial'),a=game.world.areas[ix];
  const other=a.exits[0],b=game.world.areas[other];
  assert.equal(game.rooms[other].id,'north-cut');
  const scene=MacarStone.build(game,deferred);
  const batches=deferred?scene.visible(new Set([other])):scene.batches;
  const {data:v}=batches.find(batch=>batch.ix===ix&&batch.other===other&&batch.key==='basalt');
  const start=a.size,end=MacarWorld.stride-b.size;
  // Compare only the three shared ledges of each outer shaft wall. The
  // deck edge, end caps and shaft floor have separate texture mappings.
  const ledges=[[-2,4.02],[.52,4.36],[2.6,3.9]];
  for(const side of [-1,1]){
    const rows=ledges.map(()=>new Map());
    for(let i=0;i<v.length;i+=8){
      const along=a.y-v[i+1];
      if(along<=start+1e-4||along>=end-1e-4)continue;
      const floor=a.z+(b.z-a.z)*(along-start)/(end-start);
      const row=ledges.findIndex(([h,x])=>Math.abs(v[i+2]-floor-h)<1e-4&&Math.abs(v[i]-a.x-side*x)<1e-4);
      if(row<0)continue;
      const uv=v.slice(i+3,i+5),prior=rows[row].get(along);
      if(!prior)rows[row].set(along,{uv,count:1});
      else{
        assert.deepEqual(uv,prior.uv,'Grain restarts at shaft ledge '+row);
        prior.count++;
      }
    }
    for(const row of rows){
      assert(row.size>=2);
      for(const {count} of row.values())assert(count>=4);
      assert(new Set([...row.values()].map(p=>p.uv[0])).size>1,'Grain spans the bridge');
    }
    for(const along of rows[0].keys()){
      const [low,mid,high]=rows.map(row=>row.get(along).uv[1]);
      assert(low>mid&&mid>high,'Grain runs down the shaft');
    }
  }
});
