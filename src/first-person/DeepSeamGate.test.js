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

// Room and ramp have different UVs and subdivision counts. Compare their
// actual duplicated vertices where the two surfaces meet at the north gate.
function northEdge(batches,a,other,offset=0){
  const {data:v}=batches.find(b=>b.ix===a.ix&&b.other===other&&b.key==='flag');
  const samples=[];
  for(let i=0;i<v.length;i+=8){
    if(Math.abs(v[i]-a.x-offset)<.01&&Math.abs(v[i+1]-a.y+a.size)<.001&&
       Math.abs(v[i+2]-a.z)<.001)samples.push(Array.from(v.slice(i+5,i+8)));
  }
  assert.ok(samples.length,'Missing gate floor sample at '+offset);
  for(const rgb of samples)assert.deepEqual(rgb,samples[0],'Adjacent tiles agree');
  return samples[0];
}

// Rounded reference values permit small changes in the lamp calculations.
function checkTone(rgb,reference,label){
  rgb.forEach((v,i)=>assert.ok(Math.abs(v-reference[i])<.025,label+' '+rgb));
}

for(const deferred of [false,true])test('Deep Seam north gate floor light, deferred='+deferred,()=>{
  const game=new MacarWorld.Expedition(book,null,()=>.7);
  function build(){
    const scene=MacarStone.build(game,deferred);
    return deferred?scene.visible(new Set([0,1])):scene.batches;
  }
  const room=game.world.areas[0],batches=build();
  const ramp=northEdge(batches,room,room.exits[0]);
  checkTone(ramp,[.877,.866,.995],'Passage retains its original brightness');
  // Beyond the jamb the solid wall still casts a shadow.
  for(const side of [-1,1]){
    const jamb=northEdge(batches,room,undefined,side*1.67);
    assert.ok(jamb.every(v=>v>.3&&v<.55),'Jamb retains its shadow: '+jamb);
    checkTone(northEdge(batches,room,undefined,side*2.51),
      side<0?[.474,.403,.429]:[.427,.379,.419],'Wall foot');
  }
  checkTone(northEdge(batches,game.world.areas[1],undefined,.415),
    [.284,.341,.448],'Next room');
  game.floor.guard=game.floor.lever=true;
  game.travel(2);
  assert.equal(game.s.n,2);
  checkTone(northEdge(build(),game.world.areas[0]),[.399,.396,.466],'Floor II lift');
  // The nearest flanking samples differ by about 2 cm on these two grids.
  for(const side of [0,-1,1]){
    const floor=northEdge(batches,room,undefined,side*.84);
    const passage=northEdge(batches,room,room.exits[0],side*.86);
    checkTone(floor,passage,'Opening floor meets passage at '+side*.84+' m');
  }
});
