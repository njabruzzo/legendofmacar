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

for(const deferred of [false,true])test('Walkable West Cut ribs retain contact and grain, deferred='+deferred,()=>{
  const game=new MacarWorld.Expedition(book,null,()=>.7);
  const ix=game.rooms.findIndex(r=>r.id==='west-cut'),room=game.world.areas[ix];
  const pile=room.props.find(p=>p.name==='Bones');
  assert.equal(pile.r,0);
  const scene=MacarStone.build(game,deferred);
  const shadow=scene.shadows.find(p=>p.x===pile.x&&p.y===pile.y);
  assert(shadow.w>2*pile.h&&shadow.w<3*pile.h&&shadow.h===shadow.w);
  const groups=deferred?scene.visible(new Set([ix])):scene.batches;
  const {data}=groups.find(b=>b.ix===ix&&b.other===undefined&&b.key==='bone');
  const low=[],high=[],u=new Set(),v=new Set();
  for(let i=0;i<data.length;i+=8){
    const z=(data[i+2]-room.z)/pile.h;
    assert(Math.hypot(data[i]-pile.x,data[i+1]-pile.y)<shadow.w/2);
    for(const uv of [data[i+3],data[i+4]])assert(uv>=0&&uv<=1,'No clamped edges');
    u.add(data[i+3]);
    v.add(data[i+4]);
    if(z<.2)low.push(data[i+5]);
    if(z>.8)high.push(data[i+5]);
  }
  assert(u.size>20&&v.size>20,'Grain spans both texture axes');
  const mean=a=>a.reduce((sum,x)=>sum+x,0)/a.length;
  assert(mean(high)>1.25*mean(low),'Exposed ribs catch more light than the base');
});

test('Rotating the ribs does not stretch grain beyond the tile',()=>{
  for(let turn=0;turn<16;turn++){
    const mesh=MacarStone.batches();
    mesh.model('Bones',{x:0,y:0},0,.42,turn*Math.PI/8);
    const {data}=mesh.finish().find(b=>b.key==='bone');
    for(let i=0;i<data.length;i+=8){
      assert(data[i+3]>=0&&data[i+3]<=1);
      assert(data[i+4]>=0&&data[i+4]<=1);
    }
  }
});
