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

test('The grounded Holy Anvil lights both gems only while available and stays gone on reload',()=>{
  const g=fresh();
  for(let n=2;n<=9;n++){
    g.floor.guard=g.floor.lever=true;
    g.command('travel',n);
  }
  const site=g.items.find(a=>a.act==='anvil');
  g.s.ix=site.ix;
  Object.assign(g.p,{x:site.x,y:site.y+2,yaw:0,pitch:-.3});
  function sample(game){
    const items=game.items.filter(a=>a.act==='anvil'||a.art==='holyAnvil');
    const view=Object.assign(Object.create(game),{items,mobs:[],corpses:[],shots:[],company:[],time:1,bob:0,pace:0});
    env.MacarView.render(view,true);
    return batches;
  }
  // The relics sheet has 20 transparent rows below the foot in this 200 x 193 tile.
  function grounded({holyAnvil}){
    assert.equal(holyAnvil?.length,6*8);
    assert.ok(Math.abs(holyAnvil[2]+site.h*20/193-site.z)<1e-5);
  }
  assert.ok(g.hostile(g.room)&&!g.s.combat);
  const guarded=sample(g);
  grounded(guarded);
  assert.ok(!guarded.glare);
  for(const foe of g.floor.foes[site.ix])foe.hp=0;
  g.cleanup();
  assert.ok(!g.hostile(g.room));
  g.s.combat={round:1};
  const pursued=sample(g);
  grounded(pursued);
  assert.ok(!pursued.glare);
  g.s.combat=null;
  const ready=sample(g);
  grounded(ready);
  assert.equal(ready.glare?.length,2*6*8,'One quad per blue gem');
  // Project the glint centres back into the painted tile at yaw zero.
  const gems=[0,48].map(start=>{
    const quad=ready.glare.slice(start,start+48);
    const center=axis=>quad.filter((_,i)=>i%8===axis).reduce((sum,n)=>sum+n,0)/6;
    assert.ok(center(1)>ready.holyAnvil[1],'Glint must sit in front of the anvil');
    return {x:200*(center(0)-ready.holyAnvil[0])/site.h,y:193*(1-(center(2)-ready.holyAnvil[2])/site.h)};
  }).sort((a,b)=>a.y-b.y);
  for(const [i,gem] of gems.entries()){
    assert.ok(Math.abs(gem.x-92)<8&&Math.abs(gem.y-[92,143][i])<9,JSON.stringify(gem));
  }
  assert.equal(g.nearby()?.act,'anvil');
  g.command('use');
  assert.ok(g.s.found.includes('holy_anvil'));
  const book=require('../campaign/maps/campaign-levels.json');
  const restored=new env.MacarWorld.Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
  for(const game of [g,restored]){
    const empty=sample(game);
    assert.ok(!empty.holyAnvil&&!empty.glare,'Pickup clears the painting and both glints');
  }
});
