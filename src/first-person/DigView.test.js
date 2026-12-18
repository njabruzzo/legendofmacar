'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');

// Inspect the shared batches just before the GPU or software rasterizer.
const ctx={drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
  fillRect(){},createRadialGradient(){return {addColorStop(){}};}};
const el={clientWidth:320,clientHeight:180,style:{},getContext:type=>type==='2d'?ctx:null};
const area={ix:0,x:0,y:0,size:100};
let batches,camera;
const env={
  MacarMaul:{pose:require('./Maul').pose,draw(){}},
  document:{getElementById:()=>el,createElement:()=>el},
  MacarWorld:{dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp:(v,a,b)=>Math.min(b,Math.max(a,v)),
    offset:(o,d,u,v)=>d===3?{x:o.x-v,y:o.y-u}:{x:o.x-u,y:o.y+v}},
  MacarSoftware:()=>({soft:true,reset(){},draw(cam,stat,groups){camera=cam;batches=Object.fromEntries(groups.map(g=>[g.key,g.data]));}})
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
  if(d===3)assert(remains.plain.length<full.plain.length);
  else assert.deepEqual(remains.basalt,full.basalt);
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

 // The same camera uniform feeds the WebGL and software paths. Reduced
 // motion keeps ambient illumination fixed without changing standard mode.
{
  site.stage=0;
  const steady=[],normal=[];
  for(const time of [0,.17,.4,.73,1.12,1.8]){
    game.time=time;
    env.MacarView.render(game,true);steady.push(camera.flicker);
    env.MacarView.render(game,false);normal.push(camera.flicker);
  }
  assert(steady.every(v=>v===.96),'Reduced motion removes ambient light flicker');
  assert(new Set(normal).size>1,'Standard torch illumination still flickers');
}
