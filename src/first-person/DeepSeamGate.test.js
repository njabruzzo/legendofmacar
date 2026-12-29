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
// actual duplicated vertices where the two surfaces meet at either gate.
function edge(batches,a,other,offset=0){
  return sample(batches,a.ix,other,a.x+offset,a.y-a.size,a.z);
}
function sample(batches,ix,other,x,y,z){
  const {data:v}=batches.find(b=>b.ix===ix&&b.other===other&&b.key==='flag');
  const samples=[];
  for(let i=0;i<v.length;i+=8){
    if(Math.abs(v[i]-x)<.01&&Math.abs(v[i+1]-y)<.001&&
       Math.abs(v[i+2]-z)<.001)samples.push(Array.from(v.slice(i+5,i+8)));
  }
  assert.ok(samples.length,'Missing gate floor sample at '+x+', '+y);
  for(const rgb of samples)assert.deepEqual(rgb,samples[0],'Adjacent tiles agree');
  return samples[0];
}

// Rounded reference values permit small changes in the lamp calculations.
function checkTone(rgb,reference,label){
  rgb.forEach((v,i)=>assert.ok(Math.abs(v-reference[i])<.025,label+' '+rgb));
}

for(const deferred of [false,true])test('Deep Seam ramp and Cave-In side passage lighting, deferred='+deferred,()=>{
  const game=new MacarWorld.Expedition(book,null,()=>.7);
  function build(){
    const scene=MacarStone.build(game,deferred);
    return deferred?scene.visible(new Set([0,1])):scene.batches;
  }
  const room=game.world.areas[0],batches=build();
  const ramp=edge(batches,room,room.exits[0]);
  checkTone(ramp,[.877,.866,.995],'Passage retains its original brightness');
  // Beyond the jamb the solid wall still casts a shadow.
  for(const side of [-1,1]){
    const jamb=edge(batches,room,undefined,side*1.67);
    assert.ok(jamb.every(v=>v>.3&&v<.55),'Jamb retains its shadow: '+jamb);
    checkTone(edge(batches,room,undefined,side*2.51),
      side<0?[.474,.403,.429]:[.427,.379,.419],'Wall foot');
  }
  checkTone(edge(batches,game.world.areas[1],undefined,.415),
    [.284,.341,.448],'Next room');
  // The raised room has no centre vertex. Compare each doorway to the
  // interpolated passage edge. The west corridor belongs to the next room.
  const cave=game.world.areas[room.exits[0]];
  for(const [door,dx,dy,owner,other,walls] of [
    ['south',0,1,room.ix,cave.ix,[[.286,.315,.404],[.459,.400,.434]]],
    ['east',1,0,cave.ix,cave.exits[1],[[.254,.301,.401],[.388,.505,.654]]],
    ['west',-1,0,cave.exits[3],cave.ix,[[.434,.504,.623],[.254,.301,.401]]]
  ]){
    const at=(offset,passage=false)=>sample(batches,passage?owner:cave.ix,passage?other:undefined,
      cave.x+dx*cave.size+dy*offset,cave.y+dy*cave.size+Math.abs(dx)*offset,cave.z);
    for(const side of [-1,1]){
      for(const [x,start,tolerance] of [[.415,0,.01],[1.244,.86,.05]]){
        const left=at(side*start,true),right=at(side*(start+.86),true),t=(x-start)/.86;
        at(side*x).forEach((v,i)=>assert.ok(Math.abs(v-(left[i]*(1-t)+right[i]*t))<tolerance,
          door+' floor meets passage at '+side*x+' m, channel '+i));
      }
      checkTone(at(side*2.073),walls[side<0?0:1],door+' wall foot');
    }
  }
  game.floor.guard=game.floor.lever=true;
  game.travel(2);
  assert.equal(game.s.n,2);
  checkTone(edge(build(),game.world.areas[0]),[.399,.396,.466],'Floor II lift');
  // The nearest flanking samples differ by about 2 cm on these two grids.
  for(const side of [0,-1,1]){
    const floor=edge(batches,room,undefined,side*.84);
    const passage=edge(batches,room,room.exits[0],side*.86);
    checkTone(floor,passage,'Opening floor meets passage at '+side*.84+' m');
  }
});
