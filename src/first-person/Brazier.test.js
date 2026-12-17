'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
const game=new MacarWorld.Expedition(require('../campaign/maps/campaign-levels.json'),null,()=>.7);
let warm=0,cold=0;
for(let n=1;n<=10;n++){
  if(n>1){game.floor.lever=true;game.travel(n);}
  const mesh=MacarStone.build(game);
  for(const a of game.world.areas)for(const b of a.props)if(b.brazier){
    const near=(x,y)=>Math.abs(x-y)<.00002;
    const data=key=>mesh.batches.find(o=>o.ix===a.ix&&o.other==null&&o.key===key).data;
    const gold=data('gold'),iron=data('iron');
    let lip=0,bed=0;
    for(let i=0;i<gold.length;i+=8){
      const x=Math.abs(gold[i]-b.x),y=Math.abs(gold[i+1]-b.y);
      if(x>.501||y>.501||gold[i+2]-a.z<1)continue;
      assert(gold[i+2]-a.z>1.18,'Only a thin inlay sits above the iron bowl');
      if(near(Math.min(x,y),0)&&Math.max(x,y)<.48)lip++;
    }
    assert(lip>=4,'The flared tips have recessed edges');
    for(let i=0;i<iron.length;i+=8){
      if(!near(iron[i],b.x)||!near(iron[i+1],b.y)||!near(iron[i+2]-a.z,1.18))continue;
      const ice=a.scene==='throne';
      assert(ice?iron[i+7]>iron[i+5]:iron[i+5]>iron[i+7],'Ember bed follows flame temperature');
      bed++;
    }
    assert(bed>=4,'The lip surrounds a recessed bed');
    if(a.scene==='throne')cold++;else warm++;
  }
}
assert(warm&&cold);
console.log('Brazier flares, thin trim and ember beds passed:',warm,'warm,',cold,'cold.');
