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

// Isolate the lift so other rooms, companions and encounters add no metal.
function drawLift(g,act,yaw){
  g.refresh();
  const item=g.items.find(a=>a.act===act);
  assert.ok(item,act+' on floor '+g.s.n);
  g.s.ix=item.ix;
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  Object.assign(g.p,{x:item.x-2*sn,y:item.y+2*cs,yaw,pitch:-.2});
  const view=Object.assign(Object.create(g),{items:[item],mobs:[],corpses:[],shots:[],company:[]});
  env.MacarView.render(view,true);
  assert.ok(batches.lift?.length);
  return batches;
}

test('A sealed stair wears crossed braces and a lock in front of the flame until its own exit opens',()=>{
  const g=fresh();
  for(let n=1;n<=9;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    const yaw=n%2?-Math.PI/2:.45;
    // Floor I uses the lever. On later floors it only enables lift travel.
    g.floor.lever=n!==1;
    g.floor.boss=n===1;
    const shut=drawLift(g,'stair',yaw);
    const stair=g.items.find(a=>a.act==='stair');
    const corners=new Set();
    for(let i=0;i<shut.iron.length;i+=8){
      const dx=shut.iron[i]-stair.x,dy=shut.iron[i+1]-stair.y;
      const u=dx*Math.cos(yaw)+dy*Math.sin(yaw),h=shut.iron[i+2]-stair.z;
      if(Math.abs(u)>.45)corners.add(Math.sign(u)+','+Math.sign(h-.66));
    }
    assert.equal(corners.size,4);
    assert.ok(shut.gold.length);
    const face=shut.honedSteel;
    assert.ok(face.length);
    for(let i=0;i<face.length;i+=8){
      const dx=face[i]-stair.x,dy=face[i+1]-stair.y;
      assert.ok(dy*Math.cos(yaw)-dx*Math.sin(yaw)>.24,'lock must clear the landing flame');
    }
    g.floor.lever=g.floor.boss=true;
    const open=drawLift(g,'stair',yaw);
    assert.deepEqual(open.lift,shut.lift);
    for(const key of ['iron','gold','honedSteel'])assert.equal(open[key],undefined);
  }
});

test('The return lift stays unbarred while descent is sealed',()=>{
  const g=fresh();
  g.floor.lever=true;g.travel(2);
  assert.equal(g.stair,false);
  const lift=drawLift(g,'return',0);
  for(const key of ['iron','gold','honedSteel'])assert.equal(lift[key],undefined);
});
