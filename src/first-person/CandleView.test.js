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
let lights;
env.MacarStone.build=()=>({batches:[],shadows:[],lights,dressing:[]});
load('View');env.MacarView.prepare();

test('Five wicks follow the first exit or local fires, then stand upright without moving their bases',()=>{
  const g=fresh();
  let count=0;
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    const areas=g.world.areas;
    g.floor.visited=areas.map(a=>a.ix);
    lights=areas.flatMap(a=>a.props.filter(o=>o.name==='Candelabrum_tall')
      .map(o=>({...o,z:o.h+.05,h:.36})));
    const view=Object.assign(Object.create(g),{items:[],mobs:[],corpses:[],shots:[],company:[]});
    for(const stand of lights){
      count++;
      g.s.ix=g.world.cell(stand.x,stand.y).ix;
      Object.assign(g.p,{x:stand.x+1.5,y:stand.y,yaw:-Math.PI/2,pitch:0});
      const spent=g.floor.spentBraziers={};
      let bases;
      for(;;){
        const {ix}=g.candleClue(),before=JSON.stringify(g.s);
        let dx=0,dy=0;
        if(ix===g.s.ix){
          for(const f of g.area.props.filter(p=>p.brazier)){dx+=f.x-stand.x;dy+=f.y-stand.y;}
        }else if(ix!==null){
          const next=areas[g.route(ix)[1]];
          dx=next.x-g.area.x;dy=next.y-g.area.y;
        }
        env.MacarView.render(view,true);
        assert.equal(JSON.stringify(g.s),before);
        const data=batches.flame,feet=[];
        for(let i=0;i<data.length;i+=48){
          if(Math.hypot(data[i]-stand.x,data[i+1]-stand.y)>1)continue;
          feet.push(data[i],data[i+1],data[i+2]);
          const x=data[i+16]-data[i+8],y=data[i+17]-data[i+9];
          if(ix===null)assert.ok(Math.hypot(x,y)<.0001);
          else assert.ok(x*dx+y*dy>0&&Math.abs(x*dy-y*dx)<.001,n+' / '+g.room.name);
        }
        assert.equal(feet.length,15);
        bases??=feet;
        assert.deepEqual(feet,bases);
        if(ix===null)break;
        spent[ix]=true;
      }
    }
  }
  assert.equal(count,51);
});
