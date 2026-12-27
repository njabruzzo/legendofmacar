'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm');
const {fresh}=require('./Underworld.test');

// Capture the shared geometry before rasterization, as in PlateView.
const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){},
  drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
  fillRect(){},createRadialGradient(){return {addColorStop(){}};}};
const el={clientWidth:320,clientHeight:180,style:{},getContext:type=>type==='2d'?ctx:null};
let batches;
const env={
  MacarMaul:{pose:require('./Maul').pose,draw(){}},
  document:{getElementById:()=>el,createElement:()=>el},
  MacarWorld:require('./Underworld'),
  MacarSoftware:()=>({soft:true,reset(){},draw(cam,stat,groups){batches=Object.fromEntries(groups.map(g=>[g.key,g.data]));}})
};
const load=name=>vm.runInNewContext(fs.readFileSync(require.resolve('./'+name),'utf8'),env);
load('Models');load('Stonework');
env.MacarStone.build=()=>({batches:[],shadows:[],lights:[],dressing:[]});
load('View');env.MacarView.prepare();

// Isolate the door and its replacement from other sources of light and metal.
function draw(g,item){
  const view=Object.assign(Object.create(g),{items:[item],mobs:[],corpses:[],shots:[],company:[]});
  env.MacarView.render(view,true);
  return batches;
}

test('Only a reachable, unguarded Ruby Door lights its four claws and painted centre',()=>{
  const g=fresh(),door=g.items.find(a=>a.act==='door');
  g.s.ix=door.ix;
  const yaw=Math.atan2(door.x-g.area.x,g.area.y-door.y);
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  const face=d=>Object.assign(g.p,{x:door.x-d*sn,y:door.y+d*cs,yaw,pitch:-.18});
  face(3.5);
  assert.equal(draw(g,door).glare,undefined);
  face(2.1);
  assert.equal(g.nearby(),door);
  const lit=draw(g,door);
  assert.ok(lit.door&&lit.gold&&lit.iron);
  const glints=new Set();
  for(let i=0;i<lit.glare.length;i+=6*8){
    // Project the centre of each glint into the plane of the door.
    let u=0,h=0;
    for(let j=i;j<i+6*8;j+=8){
      const x=lit.glare[j]-door.x,y=lit.glare[j+1]-door.y;
      assert.ok(y*cs-x*sn>0);
      u+=(x*cs+y*sn)/6;
      h+=(lit.glare[j+2]-door.z)/6;
    }
    const col=Math.round((u-.018)/.24),row=Math.round((h-1.15)/.33);
    assert.ok(Math.abs(u-.018-col*.24)<.01&&Math.abs(h-1.15-row*.33)<.01);
    glints.add(col+','+row);
  }
  assert.deepEqual(glints,new Set(['0,0','1,0','-1,0','0,1','0,-1']));
  g.p.yaw+=Math.PI;
  assert.notEqual(g.nearby(),door);
  assert.equal(draw(g,door).glare,undefined);
  face(2.1);
  g.command('use');
  assert.ok(g.s.combat);
  const guarded=draw(g,g.items.find(a=>a.act==='door'));
  assert.ok(guarded.gold);
  assert.equal(guarded.glare,undefined);
  for(const foe of g.floor.foes[door.ix])foe.hp=0;
  g.cleanup();g.refresh();
  const lever=draw(g,g.items.find(a=>a.act==='lever'));
  assert.ok(lever.lever);
  for(const key of ['glare','gold','iron'])assert.equal(lever[key],undefined);
});
