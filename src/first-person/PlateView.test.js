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

function plateGeometry(g,a,spent){
  const {x,y}=a.trap;
  g.s.ix=a.ix;
  Object.assign(g.p,{x:a.x,y:a.y,yaw:Math.atan2(x-a.x,a.y-y),pitch:-.32});
  if(spent)g.floor.traps[a.ix]=true;
  g.refresh();
  const items=g.items.filter(o=>o.act==='trap'&&o.ix===a.ix);
  assert.equal(items.length,spent?0:1);
  const view=Object.assign(Object.create(g),{items,mobs:[],corpses:[],shots:[],company:[],time:1,bob:0,pace:0});
  env.MacarView.render(view,true);
  const vertices=key=>{
    const data=batches[key]||[],out=[];
    for(let i=0;i<data.length;i+=8){
      const dx=data[i]-x,dy=data[i+1]-y;
      if(Math.hypot(dx,dy)>1)continue;
      out.push({dx,dy,r:Math.hypot(dx,dy),z:data[i+2]-a.z,red:data[i+5],blue:data[i+7]});
    }
    return out;
  };
  return {iron:vertices('iron'),gold:vertices('gold')};
}

test('Iron treads match the trigger radius and stay on each room floor after disarming',()=>{
  const g=fresh();
  let count=0;
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    for(const a of g.world.areas){
      if(!a.trap)continue;
      count++;
      for(const spent of [false,true]){
        const {iron}=plateGeometry(g,a,spent);
        const where='Floor '+n+', room '+a.ix+', spent='+spent;
        assert.ok(iron.length,where);
        assert.ok(iron.every(p=>p.r<=.68001&&p.z>.018&&p.z<.16),where);
        // The rim must follow the circular footprint, not just its bounding box.
        const rim=iron.filter(p=>Math.abs(p.r-.68)<1e-5);
        for(let i=0;i<8;i++){
          const angle=i*Math.PI/4;
          assert.ok(rim.some(p=>p.dx*Math.cos(angle)+p.dy*Math.sin(angle)>.64),where);
        }
      }
    }
  }
  assert.equal(count,14);
});

test('Raised red and gold teeth give way to a lower cool iron plate',()=>{
  const g=fresh(),a=g.world.areas.find(o=>o.trap);
  const armed=plateGeometry(g,a,false),spent=plateGeometry(g,a,true);
  const top=points=>Math.max(...points.map(p=>p.z));
  assert.ok(armed.gold.length&&!spent.gold.length);
  assert.ok(armed.iron.some(p=>p.red>p.blue));
  assert.ok(spent.iron.length&&spent.iron.every(p=>p.blue>=p.red));
  assert.ok(top(armed.iron)>top(spent.iron));
  assert.ok(top(armed.gold)>top(spent.iron));
});
