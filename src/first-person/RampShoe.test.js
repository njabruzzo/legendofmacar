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

test('Deep Seam · six iron shoes follow the ramp while their collars stay level',()=>{
  const game=new MacarWorld.Expedition(book,null,()=>.7);
  const [room]=game.world.areas,upper=game.world.areas[room.exits[0]];
  const near=room.y-room.size,far=upper.y+upper.size,gap=MacarWorld.gap;
  const ramp=batches=>batches.filter(b=>b.ix===room.ix&&b.other===upper.ix);
  const eager=ramp(MacarStone.build(game).batches),lazy=MacarStone.build(game,true);
  for(const area of [upper,room]){
    assert.deepEqual(ramp(lazy.visible(new Set([area.ix]))),eager);
  }
  const floor=y=>game.world.floorAt(room.x,y);
  const vertices=key=>{
    const list=[],data=eager.find(b=>b.key===key)?.data;
    assert.ok(data,'Missing ramp material '+key);
    for(let i=0;i<data.length;i+=8){
      const [x,y,z]=data.subarray(i,i+3);
      list.push({x,y,z,u:data[i+3],v:data[i+4],depth:gap-Math.abs(x-room.x),h:z-floor(y)});
    }
    return list;
  };
  // Exclude the two rails along the deck, wall trim and torch brackets.
  const iron=vertices('iron').filter(v=>v.depth<.6&&v.h<1);
  const brass=vertices('gold').filter(v=>v.h>.22&&v.h<1);
  const wood=vertices('oak').filter(v=>v.h<0);
  const eps=1e-5;
  for(const v of [...iron,...brass]){
    assert.ok(v.depth<=.18+eps,'Fitting protrudes into the walking lane');
    assert.ok(v.h>=-eps,'Iron sinks through the deck');
  }
  const shade=vertices('shade');
  assert.equal(shade.length,6*6,'One half-shadow quad per post');
  assert.ok(iron.length+brass.length+shade.length<=6*16*6,'At most 16 quads per shoe');
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const centre=near-(near-far)*(i+.5)/3;
    const here=v=>side*(v.x-room.x)>0&&Math.abs(v.y-centre)<.2;
    const sole=iron.filter(v=>here(v)&&Math.abs(v.h)<eps);
    assert.equal(new Set(sole.map(v=>v.x+','+v.y)).size,4,'Four corners meet the ramp');
    const collar=brass.filter(here);
    assert.equal(new Set(collar.map(v=>v.z)).size,2,'Both edges of the collar stay level');
    const timber=wood.filter(here);
    assert.ok(timber.length);
    for(const sign of [-1,1]){
      const end=sole.filter(v=>sign*(v.y-centre)>0);
      assert.ok(end.some(v=>v.depth<=0),'Shoe ends inside the wall');
      assert.ok(end.some(v=>v.depth>Math.max(...timber.map(p=>p.depth))&&
        Math.abs(v.y-centre)>Math.max(...timber.map(p=>Math.abs(p.y-centre)))),'Sole wraps the oak');
    }
    const shadow=shade.filter(v=>side*(v.x-room.x)>0&&Math.abs(v.y-centre)<.41);
    assert.equal(shadow.length,6);
    const corners=new Set();
    for(const p of shadow){
      assert.ok(Math.abs(p.h-.008)<eps,'Contact shadow must follow the slope');
      assert.ok(Math.abs(Math.abs(p.y-centre)-.4)<eps);
      const inset=p.depth-gap*(1-.982);
      assert.ok(Math.abs(inset)<eps||Math.abs(inset-.4)<eps);
      assert.ok(Math.abs(p.u-(.5+inset/.8))<eps,'Shadow fades into the lane');
      corners.add(p.x+','+p.y);
    }
    assert.equal(corners.size,4);
    assert.ok(game.world.free(room.x+side*(gap-.301),centre,.3),'Ramp stays walkable');
  }
});
