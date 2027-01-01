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

for(const deferred of [false,true])test('Rat Run west wall carries the grain across both courses, deferred='+deferred,()=>{
  const game=new MacarWorld.Expedition(book,null,()=>.7);
  const ix=game.rooms.findIndex(r=>r.id==='rat-run'),room=game.world.areas[ix];
  const scene=MacarStone.build(game,deferred);
  const batches=deferred?scene.visible(new Set([ix])):scene.batches;
  const {data:v}=batches.find(b=>b.ix===ix&&b.other==null&&b.key==='basalt');
  const seams=new Map(),above=[],below=[];
  // Six interior ridges meet the horizontal joint. Sample the actual
  // shared vertices, clear of the flat backing wall and the corners.
  for(let i=0;i<v.length;i+=8){
    const depth=v[i]-(room.x-room.size);
    const h=v[i+2]-room.z;
    if(depth<.01||depth>.14||h<.01||h>room.roof-.01)continue;
    const index=(v[i+1]-room.y+room.size)*7/(2*room.size);
    const ridge=Math.round(index);
    if(ridge<1||ridge>6||Math.abs(index-ridge)>1e-5)continue;
    const uv=v.slice(i+3,i+5);
    if(Math.abs(h-1.9)>1e-5){
      (h>1.9?above:below).push(uv[1]);
      continue;
    }
    const first=seams.get(ridge);
    if(!first)seams.set(ridge,{uv,count:1});
    else{
      assert.deepEqual(uv,first.uv,'Texture restarts at ridge '+ridge);
      first.count++;
    }
  }
  assert.equal(seams.size,6);
  assert(above.length&&below.length);
  for(const {count,uv} of seams.values()){
    assert(count>=4);
    assert(Math.max(...above)<uv[1]&&Math.min(...below)>uv[1],'Grain runs down both courses');
  }
  assert(new Set([...seams.values()].map(s=>s.uv[0])).size===6);
});
