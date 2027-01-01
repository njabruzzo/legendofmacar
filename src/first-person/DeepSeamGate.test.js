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
  const cave=game.world.areas[room.exits[0]];
  // Reflected light peaks halfway up the ramp and falls away toward
  // the torchlit edges and both thresholds.
  const near=room.y-room.size,far=cave.y+cave.size;
  const slope=(t,offset=0)=>sample(batches,room.ix,cave.ix,room.x+offset,
    near+(far-near)*t,room.z+(cave.z-room.z)*t);
  checkTone(slope(.5),[1.215,1.198,1.297],'Cool ramp centre');
  checkTone(slope(1/6),[1.049,1.043,1.161],'Lower ramp');
  checkTone(slope(5/6),[1.020,1.030,1.158],'Upper ramp');
  checkTone(slope(1),[.838,.848,.990],'Cave-In threshold');
  for(const side of [-1,1]){
    const x=side*MacarWorld.gap;
    checkTone(slope(.5,x/2),side<0?[1.182,1.138,1.227]:[1.224,1.157,1.231],'Ramp flank');
    checkTone(slope(.5,x),side<0?[1.076,.956,1.016]:[1.135,.982,1.022],'Torchlit edge');
  }
  // The raised room has no centre vertex. Compare each doorway to the
  // interpolated passage edge. The west corridor belongs to the next room.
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

for(const deferred of [false,true])test('Deep Seam crystal light fades across the entrance flags, deferred='+deferred,()=>{
  const game=new MacarWorld.Expedition(book,null,()=>.7);
  const room=game.world.areas[0],scene=MacarStone.build(game,deferred);
  const batches=deferred?scene.visible(new Set([room.ix])):scene.batches;
  // The two clusters sit on opposite walls, next to different torch groups.
  // Check their blue pools and the return to the original colours near the graves.
  const step=room.size/7;
  const flag=(side,column)=>sample(batches,room.ix,undefined,
    room.x+side*column*step,room.y+side*3*step,room.z);
  checkTone(flag(-1,6),[.503,1.497,2.280],'West crystal foot');
  checkTone(flag(-1,4),[1.186,1.488,1.851],'West pool');
  checkTone(flag(-1,2),[1.239,1.210,1.349],'West inner flags');
  checkTone(flag(1,6),[.717,1.432,2.034],'East crystal foot');
  checkTone(flag(1,4),[.807,1.244,1.689],'East pool');
  checkTone(flag(1,2),[.722,.974,1.288],'East inner flags');
});

test('Deep Seam shards keep a continuous grain and a polished tip on each face',()=>{
  const game=new MacarWorld.Expedition(book,null,()=>.7);
  const room=game.world.areas[0];
  const {data:v}=MacarStone.build(game).batches.find(b=>b.ix===0&&b.other==null&&b.key==='iron');
  for(const anchor of room.crystals){
    const shoulders=new Map();
    for(let i=0;i<v.length;i+=8){
      if(Math.abs(v[i]-anchor.x)>.8||Math.abs(v[i+1]-anchor.y)>.7)continue;
      // The tip and shaft share the shoulder. Their grain meets there,
      // while the polished cut returns more light than the shaft.
      if(Math.abs(v[i+4]-.315)>1e-5)continue;
      const key=v.slice(i,i+4).join();
      if(!shoulders.has(key))shoulders.set(key,new Set());
      shoulders.get(key).add(v[i+5]);
    }
    // Seven shards with six facets and two texture edges per facet.
    assert.equal(shoulders.size,7*6*2);
    for(const tones of shoulders.values()){
      assert.equal(tones.size,2);
      assert(Math.max(...tones)>1.5*Math.min(...tones));
    }
  }
});
