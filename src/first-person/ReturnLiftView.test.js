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

// Draw just the travelling platform, without nearby lamps or companions.
function draw(g,item,d,yaw){
  g.s.ix=item.ix;
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  Object.assign(g.p,{x:item.x-d*sn,y:item.y+d*cs,yaw,pitch:0});
  const view=Object.assign(Object.create(g),{items:[item],mobs:[],corpses:[],shots:[],company:[]});
  env.MacarView.render(view,true);
  assert.ok(batches.lift?.length);
  return batches;
}

test('Only return lifts carry a lit upward crest, including the smaller final landing',()=>{
  const g=fresh();
  assert.ok(!g.items.some(a=>a.act==='return'));
  g.floor.guard=g.floor.lever=true;
  g.refresh();
  for(const act of ['lift','stair']){
    const descent=draw(g,g.items.find(a=>a.act===act),2,0);
    assert.equal(descent.aura,undefined);
    assert.equal(descent.oak,undefined);
  }

  for(let n=2;n<=10;n++){
    g.floor.lever=true;
    g.travel(n);
    if(n!==2&&n!==10)continue;
    const lifts=g.items.filter(a=>a.act==='return');
    assert.ok(lifts.some(a=>a.ix===0));
    if(n===10)assert.ok(lifts.some(a=>a.h<2));
    for(const item of lifts){
      for(const d of item.ix===0?[2,12]:[2]){
        const yaw=item.ix===0?Math.PI:.37;
        const {plain,oak,aura}=draw(g,item,d,yaw);
        assert.ok(oak?.length&&aura?.length);
        // Both arms must slope up to the middle of the chain and stay
        // above the opening even on the raised final stair landing.
        let apex=0,left=0,right=0;
        for(let i=0;i<plain.length;i+=8){
          const x=plain[i]-item.x,y=plain[i+1]-item.y;
          const u=(x*Math.cos(yaw)+y*Math.sin(yaw))/item.h;
          const h=(plain[i+2]-item.z)/item.h;
          assert.ok(y*Math.cos(yaw)-x*Math.sin(yaw)>0);
          assert.ok(h>.7&&h<1);
          if(u<-.05)left=Math.max(left,h);
          else if(u>.05)right=Math.max(right,h);
          else apex=Math.max(apex,h);
        }
        assert.ok(left&&right&&apex>Math.max(left,right)+.06);
      }
    }
  }
});
