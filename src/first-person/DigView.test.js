'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');

// Inspect the shared batches just before the GPU or software rasterizer.
const ctx={drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
  fillRect(){},createRadialGradient(){return {addColorStop(){}};}};
const el={clientWidth:320,clientHeight:180,style:{},getContext:type=>type==='2d'?ctx:null};
const area={ix:0,x:0,y:0,size:100};
let batches;
const env={
  MacarMaul:{pose:require('./Maul').pose,draw(){}},
  document:{getElementById:()=>el,createElement:()=>el},
  MacarWorld:{dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clamp:(v,a,b)=>Math.min(b,Math.max(a,v))},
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
game.time+=1;
assert.deepEqual(sample(2),open,'Reduced motion keeps the glint still');
site.act='dug';
const empty=sample(3);
assert.deepEqual(empty.basalt,open.basalt,'The excavated ground stays after looting');
assert(!empty.gold&&!empty.glare,'Empty sites have no treasure or glint');
