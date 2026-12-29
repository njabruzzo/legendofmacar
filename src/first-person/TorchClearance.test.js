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
const fire={h:.96,wallTorch:true};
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
vm.runInNewContext(source('View').replace('root.MacarView={','root.scale=torchScale;root.MacarView={'),env);

test('Wall torch size eases continuously between the two clearance limits',()=>{
  const scale=env.scale;
  for(const depth of [-1,0,.082,.18])assert.equal(scale(depth),0);
  for(const depth of [.85,1,2.6])assert.equal(scale(depth),1);
  assert.ok(scale(.1801)<1e-6&&1-scale(.8499)<1e-6);
  let last=0;
  for(let i=1;i<=670;i++){
    const next=scale(.18+i/1000);
    assert.ok(next>last&&next<=1&&next-last<.003);
    last=next;
  }
});

test('Rear wall flame and sparks clear the lens without extinguishing the light',()=>{
  env.MacarView.prepare();
  const g=fresh();
  g.items=[];g.mobs=[];
  function draw(depth,rear=true,wall=true,quiet=true){
    g.behindMacar=rear;
    const eye=rear?g.behindCamera():g.p;
    Object.assign(fire,{x:eye.x,y:eye.y-depth,z:g.area.z+2.17,wallTorch:wall});
    env.MacarView.render(g,quiet);
    // Each vertex contains XYZ, UV and RGB.
    return cards.flame?cards.flame[8]-cards.flame[0]:0;
  }
  const full=draw(.85),strength=light;
  assert.ok(full>0&&strength>0);
  for(const quiet of [true,false]){
    assert.equal(draw(.082,true,true,quiet),0);
    assert.equal(cards.glare,undefined);
    assert.equal(light,strength);
  }
  assert.ok(Math.abs(draw(.515)-full/2)<1e-5);
  assert.equal(draw(.082,false),full);
  assert.equal(draw(.082,true,false),full);

  // At half clearance, the whole spark plume contracts around its lamp,
  // not just the size of each spark. Both warm and cold lamps use it.
  for(const ice of [false,true]){
    fire.ice=ice;
    const key=ice?'aura':'glare';
    draw(.515,true,false,false);
    const fullSparks=cards[key].slice(-6*48);
    draw(.515,true,true,false);
    const halfSparks=cards[key].slice(-6*48);
    assert.equal(fullSparks.length,288);
    assert.equal(halfSparks.length,288);
    const origin=[fire.x,fire.y,fire.z];
    for(let i=0;i<288;i+=8)for(let axis=0;axis<3;axis++){
      const expected=origin[axis]+(fullSparks[i+axis]-origin[axis])*.5;
      assert.ok(Math.abs(halfSparks[i+axis]-expected)<1e-5,'spark travel scales with flame');
    }
  }
  delete fire.ice;
});
