'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');

// Inspect the shared batches just before the GPU or software rasterizer.
const ctx={createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},putImageData(){},drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
  fillRect(){},createRadialGradient(){return {addColorStop(){}};}};
const el={clientWidth:320,clientHeight:180,style:{},getContext:type=>type==='2d'?ctx:null};
const area={ix:0,x:0,y:0,size:100};
let batches;
const env={
  MacarMaul:{pose:require('./Maul').pose,draw(){}},
  document:{getElementById:()=>el,createElement:()=>el},
  MacarWorld:{dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),
    offset:(o,d,u,v)=>d===3?{x:o.x-v,y:o.y-u}:{x:o.x-u,y:o.y+v}},
  MacarSoftware:()=>({soft:true,reset(){},draw(cam,stat,groups){batches=Object.fromEntries(groups.map(g=>[g.key,g.data]));}})
};
const load=name=>vm.runInNewContext(fs.readFileSync(require.resolve('./'+name),'utf8'),env);
load('Models');load('Stonework');
const site={act:'dig',ix:0,x:0,y:-3,z:1.5,stage:0};
const game={s:{n:1,ix:0},area,room:area,world:{cell:()=>area,areas:[area],floorAt:()=>site.z},
  p:{x:0,y:0,yaw:0,pitch:-.45},time:1,bob:0,pace:0,eyeZ:3,timers:{spell:0,swing:0,hurt:0},
  company:[],items:[site],mobs:[],shots:[]};
env.MacarStone.build=()=>({batches:[],shadows:[],lights:[],dressing:[]});
load('View');env.MacarView.prepare();
function sample(stage){
  site.stage=stage;
  env.MacarView.render(game,true);
  for(const data of Object.values(batches)){
    assert(data.every(Number.isFinite));
    for(let i=2;i<data.length;i+=8)assert(data[i]>=site.z,'Excavation stays above the floor');
  }
  return batches;
}
function centre({basalt}){
  for(let i=0;i<basalt.length;i+=8)if(basalt[i]===site.x&&basalt[i+1]===site.y)return basalt[i+2];
  assert.fail('Missing soil at the centre of the mound');
}
const buried=sample(0),partial=sample(1),open=sample(2);
assert(!buried.gold&&partial.gold.length,'First dig reveals the coffer');
assert.deepEqual(partial.gold,open.gold,'The chest stays put as soil is cleared');
assert(centre(buried)>centre(partial)&&centre(partial)>centre(open));
// Each fan triangle must sample the same texel at a shared vertex.
// Check the two independent texture directions too, so a flat fill fails.
for(const {basalt} of [buried,partial,open]){
  const samples=new Map();
  for(let i=0;i<basalt.length;i+=24){
    if(basalt[i]!==site.x||basalt[i+1]!==site.y)continue;
    for(let j=i;j<i+24;j+=8){
      const key=basalt.slice(j,j+3).join(',');
      const uv=basalt.slice(j+3,j+5);
      if(samples.has(key))assert.deepEqual(uv,samples.get(key),'Continuous soil across the fan');
      samples.set(key,uv);
    }
  }
  const [origin,...rim]=samples.values();
  assert(rim.some(([u,v])=>rim.some(([x,y])=>
    Math.abs((u-origin[0])*(y-origin[1])-(v-origin[1])*(x-origin[0]))>.01)),
    'Soil texture spans the mound in two dimensions');
}
game.time+=1;
assert.deepEqual(sample(2),open,'Reduced motion keeps the glint still');
site.act='dug';
const empty=sample(3);
assert.deepEqual(empty.basalt,open.basalt,'The excavated ground stays after looting');
assert(!empty.gold&&!empty.glare,'Empty sites have no treasure or glint');

// The same render pass owns both wall interactions. Check the wall plane,
// player clearance, motion setting and depletion without rebuilding the room.
for(const [d,act,art,spent] of [[3,'pixie','pixie','cutWeb'],[2,'ore','crystal','mined']]){
  Object.assign(site,{d,act,art,spent:false});
  const full=sample(0);
  assert(full.aura);
  assert.equal(!!full.pixie,d===3);
  game.time++;
  assert.deepEqual(sample(0),full);
  env.MacarView.render(game,false);
  assert.notDeepEqual(batches.aura,full.aura);
  Object.assign(site,{act:spent,spent:true,art:undefined});
  const remains=sample(0);
  assert(!remains.aura&&!remains.pixie&&!remains.iron&&!remains.undefined);
  if(d===3){
    assert(remains.plain.length<full.plain.length);
    game.timers.pixie=.65;
    assert.deepEqual(sample(0),remains,'Reduced motion shows only the torn silk');
    env.MacarView.render(game,false);
    assert.deepEqual(batches.plain,remains.plain);
    assert(batches.pixie[2]>full.pixie[2],'The freed pixie rises above the broken strands');
    game.timers.pixie=.16;
    env.MacarView.render(game,false);
    assert(batches.aura&&!batches.pixie,'Only silver dust lingers');
    game.timers.pixie=0;
    env.MacarView.render(game,false);
    assert.deepEqual(batches,remains);
  }
  else{
    assert.deepEqual(remains.basalt,full.basalt);
    game.timers.ore=.6;
    assert.deepEqual(sample(0),remains,'Reduced motion goes straight to bare rock');
    env.MacarView.render(game,false);
    assert.deepEqual(batches.iron,full.iron,'The maul must reach the wall before it breaks');
    game.timers.ore=.48;
    env.MacarView.render(game,false);
    assert(batches.aura&&batches.iron.length<full.iron.length,'Loose chips replace the vein at impact');
    assert.deepEqual(batches.basalt,full.basalt);
    game.timers.ore=0;
    game.timers.dig=.4;
    env.MacarView.render(game,false);
    assert.deepEqual(batches,remains,'Digging elsewhere cannot replay the strike');
    game.timers.dig=0;
  }
  for(const groups of [full,remains]){
    let min=Infinity,max=-Infinity,n=0;
    for(const data of Object.values(groups))for(let i=0;i<data.length;i+=8){
      const depth=d===3?data[i]-site.x:site.y-data[i+1];
      min=Math.min(min,depth);max=Math.max(max,depth);n++;
    }
    assert(min<0&&max>0&&max<.51,'Attached relief stays inside collision budget');
    assert(n<=1200,'At most 200 quads per visible landmark');
  }
}

// Context restoration prepares another renderer for the existing expedition.
// Repeated restores must still draw the same mined wall and its materials.
const beforeRestore=sample(0);
for(let i=0;i<2;i++){
  env.MacarView.prepare();
  assert.deepEqual(sample(0),beforeRestore);
}

// Three separate crowns rise above the braided rim. Their continuous colour
// across facet edges must survive both renderers' shared vertex format.
Object.assign(site,{act:'eggs',art:'chest',spent:false});
const nest=sample(0);
assert.equal(nest.glare.length,3*6*8);
assert(!nest.gold,'The cache is no longer a coffer');
const shell=16*6*8;
assert.notEqual(nest.bone[shell+5],nest.bone[shell+16+5]);
assert.equal(nest.bone[shell+16+5],nest.bone[shell+6*8+5*8+5]);
game.time+=.5;
assert.deepEqual(sample(0),nest,'Reduced motion holds the glints still');
Object.assign(site,{act:'emptyNest',art:undefined,spent:true});
const basket=sample(0);
assert.deepEqual(basket.oak,nest.oak);
assert(!basket.glare);
assert(basket.bone.length<nest.bone.length);
