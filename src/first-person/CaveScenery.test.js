'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
const game=new MacarWorld.Expedition(require('../campaign/maps/campaign-levels.json'),null,()=>.7);
// Only these seven blind west walls need space beside a broken pillar.
const shifted=['1/rat-run','2/west-rats','4/wolf-den','6/southwest-magma',
  '7/hulk-burrow','8/beholder-lair','9/forge'];
const checked=[];
let cards=0,caves=0;
for(let n=1;n<=10;n++){
  if(n>1){game.floor.lever=true;game.travel(n);}
  const mesh=MacarStone.build(game);
  const rooms=game.world.areas.filter(a=>a.cave&&a.anchor.d==null);
  caves+=rooms.length;
  cards+=mesh.dressing.filter(a=>a.art==='crystal').length;
  for(const a of game.world.areas){
    const room=n+'/'+game.rooms[a.ix].id;
    const separate=shifted.includes(room);
    if(!rooms.includes(a)&&!a.crystals)continue;
    if(separate)checked.push(room);
    // Check the sounding point, light and actual metal geometry together.
    const metal=mesh.batches.find(b=>b.ix===a.ix&&b.other==null&&b.key==='iron')?.data;
    for(const side of [-1,1]){
      const x=a.x+side*(a.size-.49),y=a.y+side*(separate&&side<0 ? .7 : 2.53);
      const anchor=a.crystals.find(c=>c.x===x);
      assert.ok(anchor,room);
      assert.equal(anchor.y,y,room);
      assert(mesh.lights.some(l=>l.x===x-side*.25&&l.y===y&&l.z===a.z+1.04),room);
      let tips=0,base=false;
      for(let i=0;i<metal?.length;i+=8){
        // The first shard starts 42 cm north of the cluster centre.
        if(Math.abs(metal[i]-x-.16)<1e-5&&Math.abs(metal[i+1]-y+.42)<1e-5&&
          Math.abs(metal[i+2]-a.z)<1e-5)base=true;
        if(Math.abs(metal[i]-x)<.8&&Math.abs(metal[i+1]-y)<.7&&
          metal[i+2]>a.z+1&&(a.scene==='forge'?metal[i+5]>metal[i+7]:metal[i+7]>metal[i+5]))tips++;
      }
      assert.ok(base,'Missing shard base at '+room+' side '+side);
      assert.ok(tips>0,'Missing shard tips at '+room+' side '+side);
    }
  }
}
console.log(caves+' cave rooms inspected across ten floors');
assert.deepEqual(checked,shifted);
assert.ok(caves>0);
assert.equal(cards,0,'Cave scenery should not display the Rune action icon');
