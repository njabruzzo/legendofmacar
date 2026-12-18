'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
const game=new MacarWorld.Expedition(require('../campaign/maps/campaign-levels.json'),null,()=>.7);
let cards=0,caves=0;
for(let n=1;n<=10;n++){
  if(n>1){game.floor.lever=true;game.travel(n);}
  const mesh=MacarStone.build(game);
  const rooms=game.world.areas.filter(a=>a.cave&&a.anchor.d==null);
  caves+=rooms.length;
  cards+=mesh.dressing.filter(a=>a.art==='crystal').length;
  for(const a of rooms){
    // Both blue formations should still rise from the side walls.
    const metal=mesh.batches.find(b=>b.ix===a.ix&&b.other==null&&b.key==='iron')?.data;
    for(const side of [-1,1]){
      const x=a.x+side*(a.size-.49),y=a.y+side*2.53;
      let tips=0;
      for(let i=0;i<metal?.length;i+=8){
        if(Math.abs(metal[i]-x)<.8&&Math.abs(metal[i+1]-y)<.7&&
          metal[i+2]>a.z+1&&metal[i+7]>metal[i+5])tips++;
      }
      assert.ok(tips>0,'Missing blue shards on floor '+n+' room '+a.ix);
    }
  }
}
console.log(caves+' cave rooms inspected across ten floors');
assert.ok(caves>0);
assert.equal(cards,0,'Cave scenery should not display the Rune action icon');
