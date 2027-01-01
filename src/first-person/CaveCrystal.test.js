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

for(const deferred of [false,true])test('Cave-In grain meets at crystal edges and shoulders, deferred='+deferred,()=>{
  const game=new MacarWorld.Expedition(book,null,()=>.7);
  const room=game.world.areas[1],scene=MacarStone.build(game,deferred);
  const batches=deferred?scene.visible(new Set([room.ix])):scene.batches;
  const {data:v}=batches.find(b=>b.ix===room.ix&&b.other==null&&b.key==='iron');
  assert.equal(room.crystals.length,2);
  for(const anchor of room.crystals){
    // The iron post behind each cluster shares the batch. Isolate the
    // six shoulder corners of each crystal by their distinct heights.
    const heights=Array.from({length:7},(_,j)=>room.z+.7*(.46+.26*((room.seed+3*j)%7)));
    const points=new Map(),columns=new Set(),rows=new Set();
    for(let i=0;i<v.length;i+=8){
      if(Math.abs(v[i]-anchor.x)>.8||Math.abs(v[i+1]-anchor.y)>.7)continue;
      if(!heights.some(z=>Math.abs(v[i+2]-z)<1e-5))continue;
      const key=v.slice(i,i+3).join(),uv=v.slice(i+3,i+5);
      if(points.has(key))assert.deepEqual(uv,points.get(key),'Broken grain at '+key);
      else points.set(key,uv);
      columns.add(uv[0]);
      rows.add(uv[1]);
    }
    assert.equal(points.size,7*6);
    assert(columns.size>=2&&rows.size>=3,'The grain spans each cluster');
  }
});
