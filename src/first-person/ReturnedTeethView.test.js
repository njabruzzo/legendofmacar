'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm');
const {fresh}=require('./Underworld.test');

// Capture the shared geometry before rasterization, as in PlateView.
const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){},
  drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
  fillRect(){},fill(){},stroke(){},createLinearGradient(){return {addColorStop(){}};},createRadialGradient(){return {addColorStop(){}};}};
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

test('Only returned teeth appear in the altar mouth before the rite',()=>{
  const g=fresh();
  function use(act){
    const a=g.items.find(o=>o.act===act);
    g.s.ix=a.ix;
    Object.assign(g.p,{x:a.x,y:a.y+1.2,yaw:0});
    assert.equal(g.nearby(),a);
    g.command('use');
  }
  for(let n=1;n<=10;n++){
    for(const m of g.mobs)m.hp=0;
    g.cleanup();
    if(n<=7&&n%2===0)use('tooth');
    if(n===8)use('hammer');
    if(n===9)use('anvil');
    if(n<10){g.floor.lever=true;g.travel(n+1);}
  }
  const altar=g.items.find(o=>o.act==='ritual');
  g.s.ix=altar.ix;
  Object.assign(g.p,{x:altar.x,y:altar.y+2,yaw:0,pitch:-.3});
  const save=JSON.stringify(g.s);
  function check(count,prepared=false){
    const item=g.items.find(o=>o.act===(prepared?'smash':'ritual'));
    assert.ok(item);
    const before=JSON.stringify(g.s);
    const view=Object.assign(Object.create(g),{items:[item],mobs:[],corpses:[],shots:[],company:[]});
    env.MacarView.render(view,true);
    assert.equal(JSON.stringify(g.s),before);
    const cards=key=>(batches[key]?.length||0)/48;
    assert.equal(cards('tooth'),count);
    assert.equal(cards('riteCoal'),prepared?7:0);
    assert.equal(cards('wildfire'),prepared?count:0);
  }
  assert.equal(g.carriedTeeth,3);
  check(4);
  const returned=g.s.altar.slice();
  g.s.altar=[returned[0],returned[0],'unknown',...g.s.found];
  check(1);
  g.s.altar=[...returned,...g.s.found];
  check(4); // A legacy duplicate is still carried.
  g.s.found=[];
  check(7);
  g.s.found=g.s.altar.slice();
  g.s.altar=[];
  check(0);
  g.s=JSON.parse(save);
  g.reload();
  check(4);
  use('ritual');
  check(7,true);
  use('smash');
  check(6,true);
});
