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

// Compare the baked vertices on the outer and central candles.
// The central ring excludes the dark wick.
for(const deferred of [false,true])test('Deep Seam wax catches more light at the rim, deferred='+deferred,()=>{
  const game=new MacarWorld.Expedition(book,null,()=>.7);
  const stand=game.area.props.find(p=>p.name==='Candelabrum_tall');
  const scene=MacarStone.build(game,deferred);
  const batches=deferred?scene.visible(new Set([0])):scene.batches;
  function medianRed(key,low,high,centre=false){
    const {data:v}=batches.find(b=>b.ix===0&&b.other===undefined&&b.key===key);
    const red=[];
    for(let i=0;i<v.length;i+=8){
      const radius=Math.hypot(v[i]-stand.x,v[i+1]-stand.y);
      const height=(v[i+2]-game.area.z)/stand.h;
      const inRing=centre?radius>.05&&radius<.11:radius>.25&&radius<.5;
      if(inRing&&height>low&&height<high)red.push(v[i+5]);
    }
    assert.ok(red.length>30,'Expected a strip of '+key+' vertices');
    return red.sort((a,b)=>a-b)[Math.floor(red.length/2)];
  }
  const foot=medianRed('plain',.73,.79),rim=medianRed('plain',.85,.89);
  assert.ok(foot>.45&&foot<.9,'Wax base shows shading');
  assert.ok(rim>foot*1.65&&rim<1.6,'Light passes through the rim');
  const stem=medianRed('plain',.80,.82,true),top=medianRed('plain',.95,.99,true);
  assert.ok(top>stem*1.65&&top<1.85,'Light passes through the centre rim');
  const cup=medianRed('gold',.68,.78);
  assert.ok(cup>.85&&cup<1.7,'The cups retain brass highlights');
});
