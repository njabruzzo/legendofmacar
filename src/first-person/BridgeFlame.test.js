'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {fresh}=require('./Underworld.test');

// Inspect the projected cards before rasterization, as in HammerLight.
const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){},
  drawImage(){},translate(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){},
  fillRect(){},createRadialGradient(){return {addColorStop(){}};}};
const el={clientWidth:320,clientHeight:568,style:{},getContext:type=>type==='2d'?ctx:null};
const fire={h:.77,wallTorch:true};
let cards,light;
const env={
  document:{getElementById:()=>el,createElement:()=>el},
  MacarWorld:require('./Underworld'),MacarFigures:{hero:()=>[],catalog:{}},
  MacarMaul:{pose:require('./Maul').pose,draw(){}},
  MacarSoftware:()=>({soft:true,reset(){},draw(cam,stat,groups){
    cards=Object.fromEntries(groups.map(g=>[g.key,g.data]));
    light=cam.lamps[3];
  }})
};
const source=name=>fs.readFileSync(require.resolve('./'+name),'utf8');
for(const name of ['Models','Stonework'])vm.runInNewContext(source(name),env);
env.MacarStone.build=()=>({batches:[],shadows:[],lights:[fire],dressing:[]});
vm.runInNewContext(source('View'),env);

test('Bridge post cups extend below the flame and recede with it at the rear lens',()=>{
  env.MacarView.prepare();
  const g=fresh();
  g.items=[];g.mobs=[];g.behindMacar=true;
  const eye=g.behindCamera();
  function draw(depth,wallTorch=true,h=.77){
    Object.assign(fire,{x:eye.x,y:eye.y-depth,z:g.area.z+2.17,wallTorch,h});
    env.MacarView.render(g,true);
    return cards;
  }
  const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' differs from '+b);
  const heights=data=>Array.from(data).filter((_,i)=>i%8===2);
  for(const ice of [false,true]){
    fire.ice=ice;
    const ordinary=draw(1,false);
    assert.ok(ordinary.flame&&!ordinary.bridgeFlame);
    const strength=light;
    const full=draw(1);
    assert.ok(full.bridgeFlame&&!full.flame);
    assert.ok(ice?strength<0:strength>0);
    assert.equal(light,strength);
    const halo=ice?'aura':'glare';
    assert.ok(full[halo]);
    assert.deepEqual(full[halo],ordinary[halo]);
    const old=heights(ordinary.flame),cup=heights(full.bridgeFlame);
    const tip=Math.max(...old);
    close(Math.max(...cup),tip);
    assert.ok(Math.min(...cup)<Math.min(...old)-.1);
    const half=draw(.515).bridgeFlame;
    for(let i=0;i<full.bridgeFlame.length;i+=8){
      close(full.bridgeFlame[i],ordinary.flame[i]);
      close(half[i]-fire.x,(full.bridgeFlame[i]-fire.x)/2);
      close(half[i+2]-fire.z,(full.bridgeFlame[i+2]-fire.z)/2);
    }
    const hidden=draw(.082);
    assert.ok(!hidden.bridgeFlame&&!hidden[halo]);
    assert.equal(light,strength);
    const wall=draw(1,true,.96);
    assert.ok(wall.flame&&!wall.bridgeFlame);
  }
});
