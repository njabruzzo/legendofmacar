'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm');
const {fresh}=require('./Underworld.test');

// Capture the shared geometry before rasterization, as in DigView.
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

function positions(groups){
  const points=[];
  for(const key of ['oak','iron','gold']){
    const data=groups[key]||[];
    for(let i=0;i<data.length;i+=8)points.push([data[i],data[i+1],data[i+2]]);
  }
  return points;
}

for(const act of ['chest','vault'])test('Looted '+act+' stays grounded and open without gold or glare',()=>{
  const g=fresh();
  const vault=act==='vault';
  if(vault)g.floor.open[0]=true;
  const site=g.landmarks().find(o=>o.act===act);
  g.s.ix=site.ix;
  Object.assign(g.p,{x:site.x,y:site.y+2,yaw:0,pitch:-.3});
  function sample(){
    const view=Object.assign(Object.create(g),{
      items:g.items.filter(o=>o.ix===site.ix&&o.act===act),
      mobs:[],corpses:[],shots:[],company:[],time:1,bob:0,pace:0
    });
    env.MacarView.render(view,true);
    return batches;
  }
  g.refresh();
  const full=sample();
  const ref=env.MacarStone.batches();
  ref.model(vault?'Chest_gold':'Chest',site,site.z,1,1.48);
  for(const {key,data} of ref.finish())assert.deepEqual(full[key],data,'Preserve the unclaimed '+key+' mesh');
  assert.ok(full.glare);
  assert.equal(full.gold?.length||0,vault?100*3*8:0);
  if(vault)g.floor.vaults[site.ix]=true;
  else g.floor.looted.push(site.ix);
  g.refresh();
  const empty=sample();
  assert.ok(!g.items.some(o=>o.ix===site.ix&&o.act===act));
  assert.ok(!empty.glare&&!empty.gold,'No reward remains on the empty chest');
  const points=positions(empty);
  assert.equal(points.length,336*3,'Keep the wood and iron of the base and lid');
  const height=points.map(p=>p[2]-site.z);
  assert.ok(Math.abs(Math.min(...height))<1e-5,'Feet touch the floor');
  // The original 43-degree vault lid rises another 38 degrees. Its
  // upper edge must clear the opening instead of covering the cavity.
  const scale=vault?1:2431/2004;
  assert.ok(Math.abs(Math.max(...height)/scale-1.0862)<.001,'Fully open lid');
  for(const [x,y,z] of points){
    if(z-site.z<.55*scale)continue;
    const forward=(x-site.x)*Math.cos(1.48)+(y-site.y)*Math.sin(1.48);
    assert.ok(forward<-.16*scale,'Lid stays at the rear');
  }
  // Compare the whole body below the lid, allowing for integer mesh quantization.
  const base=positions(full).filter(p=>p[2]-site.z<(vault?.44:.54));
  assert.ok(base.length);
  for(const [x,y,z] of base){
    assert.ok(points.some(p=>Math.hypot(p[0]-x,p[1]-y,p[2]-z)<.001),'The base must not shift on pickup');
  }
});
