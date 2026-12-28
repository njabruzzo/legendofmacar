'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {fresh}=require('./Underworld.test');
require('./Figures');
require('./Models');
// Stonework consumes the world API through the browser-style global.
globalThis.MacarWorld=require('./Underworld');
require('./Stonework');

for(const [rear,yaw,pitch,steps,expected,reachable] of [
  [false,.115,.05344,0,'orbo',false],
  [false,-.43,.075,0,'pordoom',true],
  [true,.39,-.21,5,'talpor',false]
]){
  test('Opening framed aim identifies '+expected+' without extending reach',()=>{
    const g=fresh();
    g.openingView=true;g.behindMacar=rear;
    for(let i=0;i<steps;i++)g.tick(1/60,{forward:1});
    g.face(yaw,pitch);
    let distant;
    const item=g.nearby(body=>{distant=body;});
    assert.equal((item||distant)?.act,expected);
    assert.equal(!!item,reachable);
    const before=g.allies;
    g.command('use');
    assert.equal(g.allies,before+(reachable?1:0));
    if(reachable)assert(g.s.party[item.origin].up);
  });
}

for(const [rear,yaw,pitch] of [[false,-.52,.06],[true,-.48,-.26],[false,-.46,.08],[true,-.46,-.26],[false,-.46295,.0799],[false,-.46060,.0799],[true,-.46295,-.26085],[true,-.46060,-.26085]]){
  test('A centred Fendur approach cannot awaken Pordum, rear='+rear,()=>{
    const g=fresh();
    g.openingView=true;g.behindMacar=rear;
    g.face(yaw,pitch);
    let distant;
    assert.equal(g.nearby(body=>{distant=body;}),null);
    assert.equal(distant?.act,'fendur');
    const xp=g.s.xp;
    g.command('use');
    assert.equal(g.allies,0);
    assert.equal(g.s.xp,xp);
  });
}

test('Moving toward the foreground cask does not awaken Talpor',()=>{
  const g=fresh();
  g.openingView=true;
  g.face(.44);
  for(let i=0;i<49;i++)g.tick(1/60,{forward:1});
  const barrel=g.area.props.find(o=>o.name==='Barrel'&&o.h<1);
  g.face(Math.atan2(barrel.x-g.p.x,g.p.y-barrel.y)-g.p.yaw,-.35-g.p.pitch);
  for(let i=0;i<120;i++)g.tick(1/60,{});
  assert(g.aimedDistantProp(barrel));
  assert.equal(g.nearby(),null);
  const xp=g.s.xp;
  g.command('use');
  assert.equal(g.allies,0);
  assert.equal(g.s.xp,xp);
  assert(!g.floor.searched.includes(0));
});

test('Rear camera fallback cannot recruit Orbo through Talpor',()=>{
  const g=fresh();g.openingView=true;g.behindMacar=true;
  for(let i=0;i<5;i++)g.tick(1/60,{forward:1});
  g.face(.48,-.26);
  let distant;
  assert.equal(g.nearby(body=>{distant=body;}),null);
  assert.equal(distant?.act,'talpor');
  const xp=g.s.xp;g.command('use');
  assert.equal(g.allies,0);assert.equal(g.s.xp,xp);
});
test('A visible Pordum hit remains usable at the neighboring pitch',()=>{
  const g=fresh();g.openingView=true;g.face(-.46,.06);
  assert.equal(g.nearby()?.act,'pordoom');
  g.command('use');assert.equal(g.allies,1);
});

// Independent rendered-ray witness: the basalt precedes Orbo's mantle.
test('Opening knee rubble blocks both precise and proximity awakening',()=>{
  const g=fresh();g.openingView=true;
  for(let i=0;i<5;i++)g.tick(1/60,{forward:1});
  g.face(.12,-.06);
  for(let i=0;i<120;i++)g.tick(1/60,{});
  let distant;
  assert.equal(g.nearby(body=>{distant=body;}),null);
  assert.equal(distant,undefined);
  const xp=g.s.xp;g.command('use');
  assert.equal(g.allies,0);assert.equal(g.s.xp,xp);
});

test('Knee rubble cannot recruit Pordum after awakening Orbo',()=>{
  const g=fresh();g.openingView=true;
  for(let i=0;i<5;i++)g.tick(1/60,{forward:1});
  for(let i=0;i<120;i++)g.tick(1/60,{});
  g.face(.39-g.p.yaw,-.02-g.p.pitch);
  assert.equal(g.nearby()?.act,'orbo');
  g.command('use');assert.equal(g.allies,1);
  for(let i=0;i<120;i++)g.tick(1/60,{});
  g.face(.12-g.p.yaw,-.06-g.p.pitch);
  const xp=g.s.xp;
  assert.equal(g.nearby(),null);
  g.command('use');assert.equal(g.allies,1);assert.equal(g.s.xp,xp);
  g.face(-.38-g.p.yaw,-.18-g.p.pitch);
  assert.equal(g.nearby()?.act,'pordoom');
  g.command('use');assert.equal(g.allies,2);
});

test('Reloaded unframed rubble sightline cannot recruit Pordum after Orbo',()=>{
  const g=fresh();g.openingView=true;
  for(let i=0;i<5;i++)g.tick(1/60,{forward:1});
  for(let i=0;i<120;i++)g.tick(1/60,{});
  g.face(.39-g.p.yaw,-.02-g.p.pitch);
  assert.equal(g.nearby()?.act,'orbo');
  g.command('use');assert.equal(g.allies,1);
  for(let i=0;i<120;i++)g.tick(1/60,{});
  g.face(.12-g.p.yaw,-.06-g.p.pitch);
  const worldPitch=g.p.pitch-.42*Math.max(0,1-g.pace/3)*Math.max(0,Math.cos(g.p.yaw))*Math.max(0,1-Math.abs(g.p.pitch));
  const {Expedition}=require('./Underworld');
  const book=require('../campaign/maps/campaign-levels.json');
  const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),g.rng);
  assert(!restored.openingView);
  restored.face(.12-restored.p.yaw,worldPitch-restored.p.pitch);
  const xp=restored.s.xp;
  assert.equal(restored.nearby(),null);
  restored.command('use');assert.equal(restored.allies,1);assert.equal(restored.s.xp,xp);
  // A deliberate matching world-space look must still recruit exactly once.
  g.face(-.38-g.p.yaw,-.18-g.p.pitch);
  const deliberatePitch=g.p.pitch-.42*Math.max(0,1-g.pace/3)*Math.max(0,Math.cos(g.p.yaw))*Math.max(0,1-Math.abs(g.p.pitch));
  restored.face(-.38-restored.p.yaw,deliberatePitch-restored.p.pitch);
  assert.equal(restored.nearby()?.act,'pordoom');
  restored.command('use');assert.equal(restored.allies,2);assert.equal(restored.s.xp,xp+250);
});

test('Walking out and back after opening tilt ends cannot awaken Pordum through rubble',()=>{
  const g=fresh();g.openingView=true;
  for(let i=0;i<5;i++)g.tick(1/60,{forward:1});
  for(let i=0;i<120;i++)g.tick(1/60,{});
  g.face(.39-g.p.yaw,-.02-g.p.pitch);
  assert.equal(g.nearby()?.act,'orbo');
  g.command('use');assert.equal(g.allies,1);
  g.face(-g.p.yaw,-g.p.pitch);
  for(let i=0;i<30;i++)g.tick(1/60,{side:1});
  for(let i=0;i<30;i++)g.tick(1/60,{side:-1});
  for(let i=0;i<120;i++)g.tick(1/60,{});
  assert(g.pace>=3);assert(g.openingView);
  g.face(.12-g.p.yaw,-.41254700846-g.p.pitch);
  const xp=g.s.xp;
  assert.equal(g.nearby(),null);
  g.command('use');assert.equal(g.allies,1);assert.equal(g.s.xp,xp);
  g.face(-.38-g.p.yaw,-.46767-g.p.pitch);
  assert.equal(g.nearby()?.act,'pordoom');
  g.command('use');assert.equal(g.allies,2);assert.equal(g.s.xp,xp+250);
});

test('Entrance rubble ray bounds enclose every rendered Rock4 vertex',()=>{
  const g=fresh();
  const stone=globalThis.MacarStone;
  const rocks=stone.kinRubbleBounds(g.kinRemains);
  assert.equal(rocks.length,11*g.kinRemains.length);
  assert(rocks.length>0);
  for(const rock of rocks){
    const out=stone.batches();
    out.model('Rock4',rock.p,rock.z,rock.r,rock.yaw);
    for(const {data} of out.finish())for(let i=0;i<data.length;i+=8){
      const d2=(data[i]-rock.p.x)**2+(data[i+1]-rock.p.y)**2+(data[i+2]-rock.z)**2;
      assert(d2<=rock.r2,'Float32 mesh must fit the broad phase sphere');
    }
  }
});

test('Restored entrance aim stays continuous across six metres',()=>{
  const {Expedition}=require('./Underworld');
  const book=require('../campaign/maps/campaign-levels.json');
  for(const [a,yaw,pitch,expected] of [
    [.3*Math.PI,-2.16699530848008,-.575,false],
    [57*Math.PI/180,-2.0542502799561997,-.225,true]
  ])for(const radius of [5.999,6.001]){
    const g=fresh();
    g.p.x=32+radius*Math.sin(a);g.p.y=64-radius*Math.cos(a);
    const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),g.rng);
    assert(!restored.openingView);
    restored.face(yaw-restored.p.yaw,pitch-restored.p.pitch);
    const xp=restored.s.xp;
    if(expected)assert.equal(restored.nearby()?.act,'talpor');
    restored.command('use');
    assert.equal(restored.allies,expected?1:0);
    assert.equal(restored.s.xp,xp+(expected?250:0));
  }
});

test('Walking beyond the old aim radius and restoring cannot bypass rubble',()=>{
  const {Expedition}=require('./Underworld');
  const book=require('../campaign/maps/campaign-levels.json');
  for(const ticks of [98,99])for(const reload of [false,true]){
    let g=fresh();g.openingView=true;
    for(let i=0;i<81;i++)g.tick(1/60,{side:1});
    for(let i=0;i<ticks;i++)g.tick(1/60,{forward:1});
    if(reload)g=new Expedition(book,JSON.parse(JSON.stringify(g.s)),g.rng);
    for(let i=0;i<120;i++)g.tick(1/60,{});
    g.face(-2.21-g.p.yaw,-.52-g.p.pitch);
    const xp=g.s.xp;
    assert.equal(g.nearby(),null);
    g.command('use');
    assert.equal(g.allies,0);assert.equal(g.s.xp,xp);
    g.face(-2.21-g.p.yaw,-.45-g.p.pitch);
    assert.equal(g.nearby()?.act,'talpor');
    g.command('use');assert.equal(g.allies,1);assert.equal(g.s.xp,xp+250);
  }
});
test('Remote entrance rubble cannot hide a reachable candle',()=>{
  const g=fresh();g.openingView=true;
  for(let i=0;i<112;i++)g.tick(1/60,{side:-1});
  for(let i=0;i<144;i++)g.tick(1/60,{forward:1});
  for(let i=0;i<16;i++)g.tick(1/60,{side:1});
  g.face(2.242685670349663-g.p.yaw,-.2-g.p.pitch);
  assert.equal(g.nearby()?.act,'candle');
});

test('A cold low-detail miss does not build the full mesh until needed',()=>{
  const figures=globalThis.MacarFigures,draw=figures.draw;
  const details=[];
  try{
    figures.draw=(...args)=>{
      details.push(args[5]);
      return [];
    };
    const g=fresh();g.openingView=true;g.face(-.43,.075);
    g.openingKinAim();
    assert(details.length>0&&details.every(low=>low===true));
    const cold=details.slice();
    g.openingKinAim();
    assert.deepEqual(details,cold);
  }finally{figures.draw=draw;}
});
test('A visible cold hit checks both details and reuses their meshes',()=>{
  const figures=globalThis.MacarFigures,draw=figures.draw;
  const details=[];
  try{
    figures.draw=(...args)=>{details.push(args[5]);return draw(...args);};
    const g=fresh();g.openingView=true;g.face(-.43,.075);
    assert.equal(g.openingKinAim()?.act,'pordoom');
    assert(details.includes(false));
    assert.equal(details[0],true);
    const cold=details.slice();
    assert.equal(g.openingKinAim()?.act,'pordoom');
    assert.deepEqual(details,cold);
  }finally{figures.draw=draw;}
});

test('Overlapping kin envelopes rank confirmed mesh hits, not envelope entry',()=>{
  const {Expedition}=require('./Underworld');
  const figures=globalThis.MacarFigures,draw=figures.draw;
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds;
  function triangle(y){
    return [{data:new Float32Array([
      -.3,y,.05,0,0,0,0,0,
      .3,y,.05,0,0,0,0,0,
      0,y,.65,0,0,0,0,0
    ])}];
  }
  try{
    stone.kinRubbleBounds=()=>[];
    for(const foreground of [null,-2.25,-1.5]){
      const a={origin:1,x:0,y:-1.8,z:0,burialYaw:0,size:1.54,dormant:true,ix:0,act:'pordoom'};
      const b={...a,origin:2,y:-2,act:'fendur'};
      const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
        area:{props:[]},world:{clear:()=>true},items:[a,b],kinRemains:[a,b],time:0};
      figures.draw=body=>body.origin===1?(foreground===null?[]:triangle(foreground)):triangle(-1.6);
      assert.equal(Expedition.prototype.openingKinAim.call(g),foreground===-1.5?a:b);
    }
  }finally{figures.draw=draw;stone.kinRubbleBounds=bounds;}
});

test('Settled kin repeat aim reuses exact depth, but changed rays retrace',()=>{
  const {Expedition}=require('./Underworld');
  const figures=globalThis.MacarFigures,draw=figures.draw;
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds;
  let reads=0;
  const raw=new Float32Array([
    -.3,-1.6,.05,0,0,0,0,0,
    .3,-1.6,.05,0,0,0,0,0,
    0,-1.6,.65,0,0,0,0,0
  ]);
  const data=new Proxy(raw,{get(target,key){
    if(key==='length')return target.length;
    reads++;
    return target[key];
  }});
  const body={origin:1,x:0,y:-1.8,z:0,burialYaw:0,size:1.54,dormant:true,ix:0,act:'pordoom'};
  const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[body],kinRemains:[body],time:0};
  const aim=()=>Expedition.prototype.openingKinAim.call(g);
  try{
    figures.draw=()=>[{data}];
    stone.kinRubbleBounds=()=>[];
    assert.equal(aim(),body);
    const first=reads;
    assert(first>0);
    assert.equal(aim(),body);
    assert.equal(reads,first,'identical ray should not reread triangles');
    g.p.yaw=.15;g.p.pitch=.19;
    assert.equal(aim(),null);
    const miss=reads;
    assert(miss>first,'changed ray must retrace');
    assert.equal(aim(),null);
    assert.equal(reads,miss,'identical miss should not reread triangles');
    g.p.yaw=0;g.p.pitch=.1;
    assert.equal(aim(),body);
    assert(reads>miss);
  }finally{figures.draw=draw;stone.kinRubbleBounds=bounds;}
});

test('Repeated entrance rubble rays reuse exact depth without leaking across poses or sessions',()=>{
  const {Expedition}=require('./Underworld');
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds,meshes=stone.kinRubbleMeshes;
  try{
    for(const legacy of [false,true]){
      let reads=0;
      const raw=new Float32Array([
        -.3,-1.6,.05,0,0,0,0,0,
        .3,-1.6,.05,0,0,0,0,0,
        0,-1.6,.65,0,0,0,0,0
      ]);
      const data=new Proxy(raw,{get(target,key){
        if(key==='length')return target.length;
        reads++;
        return target[key];
      }});
      const parts=[{data}];
      stone.kinRubbleBounds=legacy?undefined:()=>[
        {p:{x:0,y:-1.6},z:.3,r2:4,meshes:parts}
      ];
      stone.kinRubbleMeshes=()=>parts;
      const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
        area:{props:[]},world:{clear:()=>true},items:[],kinRemains:[],time:0};
      const aim=()=>Expedition.prototype.openingKinAim.call(g);
      assert.equal(typeof aim(),'symbol');
      const first=reads;
      assert(first>0);
      assert.equal(typeof aim(),'symbol');
      assert.equal(reads,first,'identical blocked ray should not reread rubble');
      // Miss the triangle while remaining inside its conservative mesh bounds.
      g.p.yaw=.16;
      assert.equal(aim(),null);
      const miss=reads;
      assert(miss>first,'changed aim must retrace');
      assert.equal(aim(),null);
      assert.equal(reads,miss,'identical miss should not reread rubble');
      g.kinRemains=[];
      assert.equal(aim(),null);
      assert(reads>miss,'a new session must retrace');
      g.p.yaw=0;
      assert.equal(typeof aim(),'symbol');
    }
  }finally{stone.kinRubbleBounds=bounds;stone.kinRubbleMeshes=meshes;}
});

test('Entrance rubble tracing skips only spheres strictly behind a confirmed hit',()=>{
  const {Expedition}=require('./Underworld');
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds;
  let farReads=0;
  function rock(y,far=false){
    const raw=new Float32Array([
      -.3,y,.05,0,0,0,0,0,
      .3,y,.05,0,0,0,0,0,
      0,y,.65,0,0,0,0,0
    ]);
    const data=far?new Proxy(raw,{get(target,key){
      if(key==='length')return target.length;
      farReads++;
      return target[key];
    }}):raw;
    return {p:{x:0,y},z:.35,r2:.25,meshes:[{data}]};
  }
  const near=rock(-1.6),far=rock(-3.2,true);
  const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[],kinRemains:[],time:0};
  const aim=()=>Expedition.prototype.openingKinAim.call(g);
  try{
    stone.kinRubbleBounds=()=>[near,far];
    assert.equal(typeof aim(),'symbol');
    assert.equal(farReads,0,'confirmed near rubble makes farther triangles unnecessary');
    g.kinRemains=[];
    stone.kinRubbleBounds=()=>[far,near];
    assert.equal(typeof aim(),'symbol');
    assert(farReads>0,'a farther rock encountered first must still be traced');
    const reads=farReads;
    g.kinRemains=[];
    stone.kinRubbleBounds=()=>[far];
    assert.equal(typeof aim(),'symbol');
    assert(farReads>reads,'a lone farther rock must still be traced');
  }finally{stone.kinRubbleBounds=bounds;}
});

test('Opening kin aim traces terrain only for confirmed in-range mesh hits',()=>{
  const {Expedition}=require('./Underworld');
  const figures=globalThis.MacarFigures,draw=figures.draw;
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds;
  const hit={origin:1,x:0,y:-1.8,z:0,burialYaw:0,size:1.54,dormant:true,ix:0,act:'pordoom'};
  const off={...hit,origin:2,x:2.5},far={...hit,origin:3,y:-7};
  const checked=[],drawn=[];
  let clear=true;
  const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:(p,item)=>{checked.push(item.origin);return clear;}},
    items:[off,far,hit],kinRemains:[off,far,hit],time:0};
  const aim=()=>Expedition.prototype.openingKinAim.call(g);
  try{
    figures.draw=body=>{
      drawn.push(body.origin);
      return body.origin!==1?[]:[{data:new Float32Array([
        -.3,-1.6,.05,0,0,0,0,0,
        .3,-1.6,.05,0,0,0,0,0,
        0,-1.6,.65,0,0,0,0,0
      ])}];
    };
    stone.kinRubbleBounds=()=>[];
    assert.equal(aim(),hit);
    assert.deepEqual(checked,[1],'mesh misses and out-of-range kin need no terrain ray');
    assert.deepEqual(drawn,[2,1,1],'cold misses build only low detail; out-of-range kin build neither');
    checked.length=0;clear=false;
    assert.equal(aim(),null,'a terrain-obstructed body stays unselectable');
    assert.deepEqual(checked,[1]);
  }finally{figures.draw=draw;stone.kinRubbleBounds=bounds;}
});

test('Opening aim cannot discard a settled limb outside the nominal envelope',()=>{
  const {Expedition}=require('./Underworld');
  const figures=globalThis.MacarFigures,draw=figures.draw;
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds;
  const body={origin:1,x:0,y:-2,z:0,burialYaw:0,size:1.54,dormant:true,ix:0,act:'orbo'};
  const g={s:{n:1,ix:0},p:{x:.68,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[body],kinRemains:[body],time:0};
  try{
    stone.kinRubbleBounds=()=>[];
    figures.draw=()=>[{data:new Float32Array([
      .6,-1.6,.05,0,0,0,0,0,
      .8,-1.6,.05,0,0,0,0,0,
      .7,-1.6,.65,0,0,0,0,0
    ])}];
    assert.equal(Expedition.prototype.openingKinAim.call(g),body);
  }finally{figures.draw=draw;stone.kinRubbleBounds=bounds;}
});

test('Unframed distant Orbo limb cannot awaken nearby Pordum',()=>{
  const g=fresh();
  g.openingView=false;
  Object.assign(g.p,{x:30.91211841618967,y:66.05403630746406});
  g.face(.3792036732051034,-.3805063771123649);
  let distant;
  assert.equal(g.nearby(item=>{distant=item;}),null);
  assert.equal(distant?.act,'orbo');
  const xp=g.s.xp;
  g.command('use');
  assert.equal(g.allies,0);
  assert.equal(g.s.xp,xp);
  assert(!g.s.party[1].up);
});

test('Warm turned-away aim skips mesh reads but a grazing limb remains selectable',()=>{
  const {Expedition}=require('./Underworld');
  const figures=globalThis.MacarFigures,draw=figures.draw;
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds;
  let reads=0;
  const raw=new Float32Array([
    .6,-1.6,.05,0,0,0,0,0,
    .8,-1.6,.05,0,0,0,0,0,
    .7,-1.6,.65,0,0,0,0,0
  ]);
  const data=new Proxy(raw,{get(target,key){
    if(key==='length')return target.length;
    reads++;return target[key];
  }});
  const body={origin:1,x:0,y:-2,z:0,burialYaw:0,size:1.54,dormant:true,ix:0,act:'orbo'};
  const g={s:{n:1,ix:0},p:{x:.68,y:0,yaw:Math.PI,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[body],kinRemains:[body],time:0};
  const aim=()=>Expedition.prototype.openingKinAim.call(g);
  try{
    figures.draw=()=>[{data}];stone.kinRubbleBounds=()=>[];
    assert.equal(aim(),null);
    const first=reads;assert(first>0);
    for(let i=1;i<=30;i++){g.p.yaw=Math.PI+i*.001;assert.equal(aim(),null);}
    assert.equal(reads,first,'warm off-ray queries must not read triangle vertices');
    g.p.yaw=0;
    assert.equal(aim(),body);
    assert(reads>first,'the real limb must still be traced');
  }finally{figures.draw=draw;stone.kinRubbleBounds=bounds;}
});

test('Settled opening bounds pad only once, retaining changed grazing rays',()=>{
  const {Expedition}=require('./Underworld');
  const figures=globalThis.MacarFigures,draw=figures.draw;
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds;
  const max=Math.max;
  let pads=0;
  const body={origin:1,x:0,y:-2,z:0,size:1.54,dormant:true,ix:0,act:'orbo'};
  const g={s:{n:1,ix:0},p:{x:.68,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[body],kinRemains:[body],time:0};
  const aim=()=>Expedition.prototype.openingKinAim.call(g);
  try{
    figures.draw=()=>[{data:new Float32Array([
      .6,-1.6,.05,0,0,0,0,0,
      .8,-1.6,.05,0,0,0,0,0,
      .7,-1.6,.65,0,0,0,0,0
    ])}];
    stone.kinRubbleBounds=()=>[];
    Math.max=(...args)=>{
      if(args.length===3&&args[0]===1)pads++;
      return max(...args);
    };
    assert.equal(aim(),body);
    const initial=pads;
    assert.equal(initial,6,'each of two detail bounds pads three axes');
    for(let i=1;i<=30;i++){
      g.p.yaw=Math.PI+i*.001;
      assert.equal(aim(),null);
    }
    g.p.yaw=.001;
    assert.equal(aim(),body);
    assert.equal(pads,initial,'cached bounds must not recompute padding');
  }finally{Math.max=max;figures.draw=draw;stone.kinRubbleBounds=bounds;}
});

test('A detail-only Orbo silhouette cannot awaken assisted Pordum',()=>{
  const g=fresh();
  g.openingView=true;
  for(let i=0;i<10;i++)g.tick(1/60,{forward:1});
  for(let i=0;i<120;i++)g.tick(1/60,{});
  g.face(.079,-.12);
  const xp=g.s.xp;
  g.command('use');
  assert.equal(g.allies,0);
  assert.equal(g.s.xp,xp);
  assert(!g.s.party[1].up);
});

test('Detail disagreement vetoes only a different assisted brother',()=>{
  const {Expedition}=require('./Underworld');
  const figures=globalThis.MacarFigures,draw=figures.draw;
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds;
  const pordum={origin:1,x:0,y:-2,z:0,dormant:true,ix:0,act:'pordoom'};
  const orbo={...pordum,origin:2,x:.3,act:'orbo'};
  const triangle=[{data:new Float32Array([
    -.3,-1.6,.05,0,0,0,0,0,
    .3,-1.6,.05,0,0,0,0,0,
    0,-1.6,.65,0,0,0,0,0
  ])}];
  try{
    stone.kinRubbleBounds=()=>[];
    for(const low of [false,true])for(const hit of [null,pordum,orbo]){
      const bodies=[{...pordum},{...orbo}];
      figures.draw=(body,z,time,settled,yaw,detail)=>
        body.origin===hit?.origin&&detail===low?triangle:[];
      const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
        area:{props:[]},world:{clear:()=>true},items:bodies,kinRemains:bodies,time:0};
      const aim=()=>Expedition.prototype.openingKinAim.call(g,bodies[0]);
      if(hit===orbo)assert.equal(typeof aim(),'symbol');
      else assert.equal(aim(),null);
    }
  }finally{figures.draw=draw;stone.kinRubbleBounds=bounds;}
});

test('Detail veto reuses exact per-detail depth but retraces a changed ray',()=>{
  const {Expedition}=require('./Underworld');
  const figures=globalThis.MacarFigures,draw=figures.draw;
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds;
  const body={origin:2,x:0,y:-2,z:0,dormant:true,ix:0,act:'orbo'};
  const fallback={origin:1,dormant:true,act:'pordoom'};
  const reads=[0,0];
  const vertices=[-.3,-1.6,.05,0,0,0,0,0,
    .3,-1.6,.05,0,0,0,0,0,0,-1.6,.65,0,0,0,0,0];
  const miss=[-.3,-1.6,.05,0,0,0,0,0,
    -.3,-1.6,.65,0,0,0,0,0,.3,-1.6,.65,0,0,0,0,0];
  const mesh=(values,i)=>[{data:new Proxy(new Float32Array(values),{
    get(target,key){if(key==='length')return target.length;reads[i]++;return target[key];}
  })}];
  try{
    stone.kinRubbleBounds=()=>[];
    const low=mesh(vertices,0),high=mesh(miss,1);
    figures.draw=(body,z,time,settled,yaw,detail)=>detail?low:high;
    const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
      area:{props:[]},world:{clear:()=>true},items:[body],kinRemains:[body],time:0};
    const aim=target=>Expedition.prototype.openingKinAim.call(g,target);
    assert.equal(aim(),null);
    const first=reads.slice();
    assert(first.every(n=>n>0));
    assert.equal(typeof aim(fallback),'symbol');
    assert.deepEqual(reads,first,'veto must reuse previously traced detail depths');
    g.p.yaw=.01;
    assert.equal(typeof aim(fallback),'symbol');
    assert(reads.every((n,i)=>n>first[i]),'changed ray must retrace both details');
    const second=reads.slice();
    assert.equal(typeof aim(fallback),'symbol');
    assert.deepEqual(reads,second);
  }finally{figures.draw=draw;stone.kinRubbleBounds=bounds;}
});

test('A directly aimed foreground candle survives the opening kin-only veto',()=>{
  const g=fresh();g.openingView=true;g.behindMacar=false;
  // Independent QA witness, with the world pose fixed to avoid walk drift.
  g.p.x=29.22;g.p.y=59;
  g.face(Math.PI-g.p.yaw,-.40-g.p.pitch);
  for(let i=0;i<120;i++)g.tick(1/60,{});
  const xp=g.s.xp;
  for(let y=-10;y<=10;y++)for(let p=-50;p<=-30;p++){
    g.face(Math.PI+y/100-g.p.yaw,p/100-g.p.pitch);
    assert.equal(g.nearby()?.act,'candle','aim '+y+','+p);
    delete g.fx.candle;g.command('use');
    assert(g.fx.candle,'candle clue at '+y+','+p);
    assert.equal(g.allies,0);assert.equal(g.s.xp,xp);
  }
});


test('Distant opening candle aim never awakens off-axis Fendur',()=>{
  for(let i=0;i<30;i++){
    const g=fresh();g.openingView=false;g.behindMacar=false;
    g.p.x=29.19442;g.p.y=63.77-i*.06037;
    for(let tick=0;tick<120;tick++)g.tick(1/60,{});
    const stand=g.area.props.filter(o=>o.name==='Candelabrum_tall')
      .sort((a,b)=>Math.hypot(a.x-g.p.x,a.y-g.p.y)-Math.hypot(b.x-g.p.x,b.y-g.p.y))[0];
    const yaw=Math.atan2(stand.x-g.p.x,g.p.y-stand.y);
    const distance=Math.hypot(stand.x-g.p.x,stand.y-g.p.y);
    g.face(yaw-g.p.yaw,-g.p.pitch);
    if(distance>2.4)assert.equal(g.nearby()?.act,'fendur','level assist '+i);
    g.face(0,-.35-g.p.pitch);
    const xp=g.s.xp;
    assert.equal(g.nearby()?.act,distance>2.4?undefined:'candle','downward aim '+i);
    g.command('use');
    assert.equal(g.allies,0,'allies '+i);assert.equal(g.s.xp,xp,'XP '+i);
    if(distance<=2.4)assert(g.fx.candle,'reachable clue '+i);
  }
});

test('Distant candle hint cutoff cannot awaken Fendur beyond four metres',()=>{
  for(let cm=390;cm<=440;cm++){
    const g=fresh();g.openingView=false;g.behindMacar=false;
    g.p.x=29.19442;g.p.y=59.78+Math.sqrt((cm/100)**2-(g.p.x-29.22)**2);
    for(let tick=0;tick<120;tick++)g.tick(1/60,{});
    const yaw=Math.atan2(29.22-g.p.x,g.p.y-59.78);
    g.face(yaw-g.p.yaw,-g.p.pitch);
    assert.equal(g.nearby()?.act,'fendur','level assist '+cm);
    g.face(0,-.30-g.p.pitch);
    const xp=g.s.xp;
    g.command('use');
    assert.equal(g.allies,0,'allies '+cm);
    assert.equal(g.s.xp,xp,'XP '+cm);
  }
});

test('Opening candle mesh distinguishes camera and stance hits from floor misses',()=>{
  for(const [rear,sneak,pitch,recruit,yaw] of [
    [false,false,-.35,false],[true,false,-.35,false],[false,true,-.35,false],
    [true,false,-.03,false],[true,true,-.07,false],
    [false,false,-.528,false],[false,false,-.529,true],
    [false,true,-.356,false],[false,true,-.357,true],
    [false,false,0,true],[true,false,0,true],[true,true,0,true],
    [false,false,-.35,true,1.21621272]
  ]){
    const g=fresh();g.openingView=false;g.behindMacar=rear;
    g.p.x=29.19442;g.p.y=62.40054;
    for(let tick=0;tick<120;tick++)g.tick(1/60,{sneak});
    g.face((yaw??.009761036882645)-g.p.yaw,pitch-g.p.pitch);
    const xp=g.s.xp,label=[rear,sneak,pitch,yaw].join(',');
    assert.equal(g.nearby()?.act,recruit?'fendur':undefined,label);
    g.command('use');
    assert.equal(g.allies,recruit?1:0,label);
    assert.equal(g.s.xp,xp+(recruit?250:0),label);
  }
});

test('Opening stand hits override tight centre assist and stand-edge cutoffs',()=>{
  const poses=[];
  for(let cm=440;cm<=590;cm+=5)
    poses.push({y:59.78+Math.sqrt((cm/100)**2-.02558**2),pitch:-.16});
  poses.push({y:64.77993456593184,pitch:-.16,yaw:.12950649352,recruit:true},
    {y:62.40054,pitch:-.03,yaw:.169761036882645},
    {y:62.40054,pitch:-.03,yaw:.16076103688,rear:true});
  for(const {y,pitch,yaw,rear=false,recruit=false} of poses){
    const g=fresh();g.openingView=false;g.behindMacar=rear;
    g.p.x=29.19442;g.p.y=y;
    for(let tick=0;tick<120;tick++)g.tick(1/60,{});
    const aim=yaw??Math.atan2(29.22-g.p.x,g.p.y-59.78);
    g.face(aim-g.p.yaw,pitch-g.p.pitch);
    const xp=g.s.xp,label=[y,aim,pitch,rear].join(',');
    assert.equal(g.nearby()?.act,recruit?'fendur':undefined,label);
    g.command('use');
    assert.equal(g.allies,recruit?1:0,label);
    assert.equal(g.s.xp,xp+(recruit?250:0),label);
  }
});


test('Visible distant Pordum and a close candle cannot awaken a different brother',()=>{
  const {Expedition}=require('./Underworld');
  const book=require('../campaign/maps/campaign-levels.json');
  for(const [x,y,yaw,pitch,sneak,expected] of [
    [35.65,63.05,-1.51160628787,-.17593962545,true,'pordoom'],
    [36.25,63.05,-1.52234941723,-.14444157837,true,'pordoom'],
    [29.52,58.98,3.24126130608,-.29700766725,false,'candle']
  ])for(const rear of [false,true]){
    const g=fresh();g.openingView=false;g.behindMacar=rear;
    Object.assign(g.p,{x,y});
    for(let tick=0;tick<120;tick++)g.tick(1/60,{sneak});
    g.face(yaw-g.p.yaw,pitch-g.p.pitch);
    const xp=g.s.xp,label=[x,y,rear].join(',');
    let approach;
    const item=g.nearby(body=>{approach=body;});
    assert.equal((item||approach)?.act,expected,label);
    assert.equal(!!item,expected==='candle',label);
    g.command('use');
    assert.equal(g.allies,0,label);assert.equal(g.s.xp,xp,label);
    if(expected==='candle')assert(g.fx.candle,label);
    const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)));
    assert.equal(restored.allies,0,label);assert.equal(restored.s.xp,xp,label);
  }
});

test('Opening rubble seam cannot awaken an off-ray brother',()=>{
  const {Expedition}=require('./Underworld');
  const book=require('../campaign/maps/campaign-levels.json');
  for(const rear of [false,true])for(const delta of [0,.004,.005,.006,.007,.008,.009,.010]){
    const g=fresh();g.openingView=false;g.behindMacar=rear;
    Object.assign(g.p,{x:36.25,y:63.05});
    for(let tick=0;tick<120;tick++)g.tick(1/60,{sneak:true});
    g.face(-1.52234941723+delta-g.p.yaw,-.14444157837-g.p.pitch);
    const xp=g.s.xp,label=[rear,delta].join(',');
    assert.equal(g.nearby(),null,label);
    g.command('use');
    assert.equal(g.allies,0,label);assert.equal(g.s.xp,xp,label);
    const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)));
    assert.equal(restored.allies,0,label);assert.equal(restored.s.xp,xp,label);
  }
});


test('Opening approach names the visible distant brother at rubble seams',()=>{
  const {Expedition}=require('./Underworld');
  const book=require('../campaign/maps/campaign-levels.json');
  for(const [rear,x,yaw,pitch] of [
    [true,36.25,-1.52234941723+.009,-.14444157837],
    [true,36.25,-1.52234941723+.010,-.14444157837],
    [true,36.25,-1.52234941723+.019,-.14444157837+.010],
    [true,36.25,-1.52234941723+.020,-.14444157837+.010],
    [false,35.65,-1.51160628787+.014,-.17593962545-.020]
  ]){
    const g=fresh();g.openingView=false;g.behindMacar=rear;
    Object.assign(g.p,{x,y:63.05});
    for(let tick=0;tick<120;tick++)g.tick(1/60,{sneak:true});
    g.face(yaw-g.p.yaw,pitch-g.p.pitch);
    const xp=g.s.xp,label=[rear,x,yaw,pitch].join(',');
    let hint;
    assert.equal(g.nearby(body=>{hint=body;}),null,label);
    assert.equal(hint?.act,'pordoom',label);
    g.command('use');
    assert.equal(g.allies,0,label);assert.equal(g.s.xp,xp,label);
    const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)));
    assert.equal(restored.allies,0,label);assert.equal(restored.s.xp,xp,label);
  }
});

test('Settled bounds tolerate nonfinite mesh vertices by tracing instead of rejecting',()=>{
  const {Expedition}=require('./Underworld');
  const figures=globalThis.MacarFigures,draw=figures.draw;
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds;
  const valid=[-.3,-1.6,.05,0,0,0,0,0,.3,-1.6,.05,0,0,0,0,0,0,-1.6,.65,0,0,0,0,0];
  try{
    stone.kinRubbleBounds=()=>[];
    for(const axis of [0,1,2]){
      const bad=valid.slice();bad[axis]=NaN;
      const body={origin:1,x:0,y:-1.8,z:0,burialYaw:0,size:1.54,dormant:true,ix:0,act:'pordoom'};
      const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
        area:{props:[]},world:{clear:()=>true},items:[body],kinRemains:[body],time:0};
      figures.draw=()=>[{data:new Float32Array([...bad,...valid])}];
      assert.equal(Expedition.prototype.openingKinAim.call(g),body);
    }
  }finally{figures.draw=draw;stone.kinRubbleBounds=bounds;}
});

test('Turning away from and back to a settled brother refreshes aim without rebuilding meshes',()=>{
  const {Expedition}=require('./Underworld');
  const figures=globalThis.MacarFigures,draw=figures.draw;
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds;
  const triangle=new Float32Array([-.3,-1.6,.05,0,0,0,0,0,.3,-1.6,.05,0,0,0,0,0,0,-1.6,.65,0,0,0,0,0]);
  const body={origin:1,x:0,y:-1.8,z:0,burialYaw:0,size:1.54,dormant:true,ix:0,act:'pordoom'};
  const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[body],kinRemains:[body],time:0};
  let draws=0;
  try{
    stone.kinRubbleBounds=()=>[];
    figures.draw=()=>{draws++;return [{data:triangle}];};
    const aim=()=>Expedition.prototype.openingKinAim.call(g);
    assert.equal(aim(),body);
    for(let i=0;i<20;i++){
      g.p.yaw=.45;assert.equal(aim(),null);
      g.p.yaw=0;assert.equal(aim(),body);
    }
    assert.equal(draws,2);
  }finally{figures.draw=draw;stone.kinRubbleBounds=bounds;}
});

test('King’s Stair vault has a masonry back wall, not a second iron seal',()=>{
  const g=fresh();
  const a=g.world.areas[13];
  assert(a.secret,'expected the reported vault');
  const {offset}=require('./Underworld');
  const center=offset(a,a.secret.d,0,7.52);
  const edge=offset(a,a.secret.d,1,7.52);
  const tx=edge.x-center.x,ty=edge.y-center.y;
  const batches=globalThis.MacarStone.build(g,true).visible(new Set([a.ix]));
  let triangles=0;
  for(const batch of batches){
    if(batch.ix!==a.ix||batch.other!==undefined||batch.seal)continue;
    for(let i=0;i<batch.data.length;i+=24){
      const vertices=[i,i+8,i+16].map(j=>[
        batch.data[j]-center.x,batch.data[j+1]-center.y,batch.data[j+2]-a.z
      ]);
      if(!vertices.every(([x,y,z])=>Math.abs(x*ty-y*tx)<.0001&&
        Math.abs(x*tx+y*ty)<=1.1901&&z>=-.0001&&z<=3.0601))continue;
      assert.equal(batch.key,'ashlar','the vault back must not resemble an interactive seal');
      triangles++;
    }
  }
  assert(triangles>0,'expected rendered rear-wall triangles');
});

test('Opening rubble ray cache refreshes on a turn and preserves the foreground veto',()=>{
  const {Expedition}=require('./Underworld');
  const figures=globalThis.MacarFigures,draw=figures.draw;
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds,meshes=stone.kinRubbleMeshes;
  const triangle=y=>new Float32Array([
    -.3,y,.05,0,0,0,0,0,
     .3,y,.05,0,0,0,0,0,
      0,y,.65,0,0,0,0,0
  ]);
  const body={origin:1,x:0,y:-1.8,z:0,burialYaw:0,size:1.54,dormant:true,ix:0,act:'pordoom'};
  const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[body],kinRemains:[body],time:0};
  try{
    // Exercise the supported mixed-version path without constructing authored rocks.
    stone.kinRubbleBounds=undefined;
    let builds=0;
    stone.kinRubbleMeshes=()=>{builds++;return [{data:triangle(-1)}];};
    figures.draw=()=>[{data:triangle(-1.6)}];
    const aim=()=>Expedition.prototype.openingKinAim.call(g);
    for(let i=0;i<20;i++){
      g.p.yaw=0;assert.equal(typeof aim(),'symbol');
      assert.equal(typeof aim(),'symbol');
      g.p.yaw=.45;assert.equal(aim(),null);
    }
    assert.equal(builds,1,'turns must reuse static rubble meshes');
  }finally{figures.draw=draw;stone.kinRubbleBounds=bounds;stone.kinRubbleMeshes=meshes;}
});

test('Legacy rubble tracing handles many mesh batches without spreading ray depths',()=>{
  const {Expedition}=require('./Underworld');
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds,meshes=stone.kinRubbleMeshes;
  const empty={data:new Float32Array(0)};
  const hit={data:new Float32Array([
    -.3,-1.6,.05,0,0,0,0,0,
    .3,-1.6,.05,0,0,0,0,0,
    0,-1.6,.65,0,0,0,0,0
  ])};
  const parts=Array(160000).fill(empty);
  parts[parts.length-1]=hit;
  const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[],kinRemains:[],time:0};
  const aim=()=>Expedition.prototype.openingKinAim.call(g);
  try{
    stone.kinRubbleBounds=undefined;
    stone.kinRubbleMeshes=()=>parts;
    assert.equal(typeof aim(),'symbol');
    g.p.yaw=.3;
    assert.equal(aim(),null);
    g.kinRemains=[];
    g.p.yaw=0;
    stone.kinRubbleMeshes=()=>[];
    assert.equal(aim(),null);
  }finally{stone.kinRubbleBounds=bounds;stone.kinRubbleMeshes=meshes;}
});

test('Entrance rubble skips square roots until a confirmed closer depth can prune',()=>{
  const {Expedition}=require('./Underworld');
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds,sqrt=Math.sqrt;
  let roots=0;
  const rock=(y)=>({p:{x:0,y},z:.3,r2:4,meshes:[{data:new Float32Array([
    -.3,y,.05,0,0,0,0,0,.3,y,.05,0,0,0,0,0,0,y,.65,0,0,0,0,0
  ])}]});
  const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[],kinRemains:[],time:0};
  try{
    stone.kinRubbleBounds=()=>[rock(-1.6),rock(-1.2)];
    Math.sqrt=x=>{roots++;return sqrt(x);};
    assert.equal(typeof Expedition.prototype.openingKinAim.call(g),'symbol');
    assert.equal(roots,0,'first hit and nearer sphere need no square root');
  }finally{Math.sqrt=sqrt;stone.kinRubbleBounds=bounds;}
});


test('Opening stand repeat aim reuses the exact hit without stale camera results',()=>{
  const stone=globalThis.MacarStone,original=stone.batches;
  let reads=0;
  try{
    stone.batches=(...args)=>{
      const out=original(...args),model=out.model,finish=out.finish;
      let stand=false;
      out.model=(name,...rest)=>{if(name==='Candelabrum_tall')stand=true;return model(name,...rest);};
      out.finish=()=>{const parts=finish();return stand?parts.map(part=>({...part,
        data:new Proxy(part.data,{get(target,key){
          if(key!=='length')reads++;
          return target[key];
        }})})):parts;};
      return out;
    };
    const g=fresh();g.openingView=false;g.behindMacar=false;
    g.p.x=29.19442;g.p.y=62.40054;
    for(let tick=0;tick<120;tick++)g.tick(1/60,{});
    g.face(.009761036882645-g.p.yaw,-.35-g.p.pitch);
    assert.equal(g.nearby()?.act,undefined);
    const first=reads;assert(first>0,'stand geometry must be sampled');
    assert.equal(g.nearby()?.act,undefined);
    assert.equal(reads,first,'unchanged ray must not reread stand triangles');
    g.face(0,-.529-g.p.pitch);
    assert.equal(g.nearby()?.act,'fendur');
    g.face(0,-.35-g.p.pitch);
    assert.equal(g.nearby()?.act,undefined);
    assert(reads>first,'changed and restored ray must retrace');
    const xp=g.s.xp;g.command('use');
    assert.equal(g.allies,0);assert.equal(g.s.xp,xp);
  }finally{stone.batches=original;}
});

test('Opening rubble cache follows the active mesh helper without leaking stale hits',()=>{
  const {Expedition}=require('./Underworld');
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds,meshes=stone.kinRubbleMeshes;
  const parts=[{data:new Float32Array([
    -.3,-1.6,.05,0,0,0,0,0,.3,-1.6,.05,0,0,0,0,0,0,-1.6,.65,0,0,0,0,0
  ])}];
  const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[],kinRemains:[],time:0};
  const aim=()=>Expedition.prototype.openingKinAim.call(g);
  const rock={p:{x:0,y:-1.6},z:.3,r2:4,meshes:parts};
  try{
    stone.kinRubbleBounds=()=>[rock];
    stone.kinRubbleMeshes=undefined;
    assert.equal(typeof aim(),'symbol','bounds-only client still sees rubble');
    stone.kinRubbleBounds=undefined;
    stone.kinRubbleMeshes=()=>[];
    assert.equal(aim(),null,'legacy helper must not reuse the bounded hit');
    stone.kinRubbleMeshes=()=>parts;
    assert.equal(typeof aim(),'symbol','replaced helper must retrace identical camera ray');
    stone.kinRubbleBounds=()=>[rock];
    g.p.yaw=.3;
    assert.equal(aim(),null,'switching representation during a turn must not throw');
    g.p.yaw=0;
    assert.equal(typeof aim(),'symbol');
  }finally{stone.kinRubbleBounds=bounds;stone.kinRubbleMeshes=meshes;}
});

test('Pre-aim Stonework exports cannot awaken kin through rendered knee rubble',()=>{
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds,meshes=stone.kinRubbleMeshes;
  try{
    // The deployed pre-aim renderer exports only batches/build/point.
    delete stone.kinRubbleBounds;delete stone.kinRubbleMeshes;
    for(const recruitOrbo of [false,true]){
      const g=fresh();g.openingView=true;
      for(let i=0;i<5;i++)g.tick(1/60,{forward:1});
      for(let i=0;i<120;i++)g.tick(1/60,{});
      if(recruitOrbo){
        g.face(.39-g.p.yaw,-.02-g.p.pitch);
        assert.equal(g.nearby()?.act,'orbo');
        g.command('use');assert.equal(g.allies,1);
        for(let i=0;i<120;i++)g.tick(1/60,{});
      }
      g.face(.12-g.p.yaw,-.06-g.p.pitch);
      const xp=g.s.xp,count=g.allies;
      assert.equal(g.nearby(),null);
      g.command('use');
      assert.equal(g.allies,count);assert.equal(g.s.xp,xp);
      if(recruitOrbo){
        g.face(-.38-g.p.yaw,-.18-g.p.pitch);
        assert.equal(g.nearby()?.act,'pordoom');
        g.command('use');assert.equal(g.allies,2);assert.equal(g.s.xp,xp+250);
      }
    }
  }finally{stone.kinRubbleBounds=bounds;stone.kinRubbleMeshes=meshes;}
});

test('Pre-aim Stonework defers rock mesh construction on a cold ray facing away',()=>{
  const {Expedition}=require('./Underworld');
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds,meshes=stone.kinRubbleMeshes;
  const batches=stone.batches;
  let built=0;
  try{
    delete stone.kinRubbleBounds;delete stone.kinRubbleMeshes;
    stone.batches=(...args)=>{
      const out=batches(...args),model=out.model;
      out.model=(...params)=>{if(params[0]==='Rock4')built++;return model(...params);};
      return out;
    };
    const bodies=Array.from({length:4},(_,i)=>({
      origin:i+1,x:(i-1.5)*2,y:-2-i*.5,z:0,burialYaw:i*.6
    }));
    const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:Math.PI,pitch:.1},eyeZ:.4,
      area:{props:[]},world:{clear:()=>true},items:[],kinRemains:bodies,time:0};
    assert.equal(Expedition.prototype.openingKinAim.call(g),null);
    assert.equal(built,0,'a cold off-ray miss should not build 44 rock meshes');
  }finally{stone.batches=batches;stone.kinRubbleBounds=bounds;stone.kinRubbleMeshes=meshes;}
});

test('Legacy rubble batches skip triangle reads on a changed ray outside settled bounds',()=>{
  const {Expedition}=require('./Underworld');
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds,meshes=stone.kinRubbleMeshes;
  let reads=0;
  const data=new Proxy(new Float32Array([
    -.3,-1.6,.05,0,0,0,0,0,.3,-1.6,.05,0,0,0,0,0,0,-1.6,.65,0,0,0,0,0
  ]),{get(target,key){if(key!=='length')reads++;return target[key];}});
  const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[],kinRemains:[],time:0};
  const aim=()=>Expedition.prototype.openingKinAim.call(g);
  try{
    stone.kinRubbleBounds=undefined;
    stone.kinRubbleMeshes=()=>[{data}];
    assert.equal(typeof aim(),'symbol');
    reads=0;
    for(let i=0;i<32;i++){
      g.p.yaw=.6+i*.02;
      assert.equal(aim(),null);
    }
    assert.equal(reads,0,'changed off-mesh rays should skip triangle reads');
    g.p.yaw=0;
    assert.equal(typeof aim(),'symbol');
    assert(reads>0,'return to the original ray must trace the cached mesh');
  }finally{stone.kinRubbleBounds=bounds;stone.kinRubbleMeshes=meshes;}
});


test('Opening rock bounds reuse immutable model radius across expeditions',()=>{
  const {kinRubbleBounds}=require('./Underworld');
  const models=globalThis.MacarModels,original=models.Rock4;
  const vertices=original[1];
  let reads=0;
  const proxy=new Proxy(vertices,{get(target,key){
    if(key!=='length')reads++;
    return target[key];
  }});
  const rock=original.slice();rock[1]=proxy;
  const bodies=[{origin:1,x:0,y:-2,z:0,burialYaw:.4}];
  try{
    const expected=kinRubbleBounds(bodies);
    models.Rock4=rock;
    assert.deepEqual(kinRubbleBounds(bodies),expected);
    const first=reads;assert(first>0,'cold model radius must sample vertices');
    for(let i=0;i<32;i++)assert.deepEqual(kinRubbleBounds(bodies.map(b=>({...b}))),expected);
    assert.equal(reads,first,'new expedition must not rescan the same authored model');
    const replacement=rock.slice();replacement[1]=[0,0,8192];
    models.Rock4=replacement;
    const changed=kinRubbleBounds(bodies);
    assert.equal(changed[0].r2,(changed[0].r*2+.0001)**2);
    models.Rock4=rock;
    assert.deepEqual(kinRubbleBounds(bodies),expected);
    assert.equal(reads,first,'returning to the original model must reuse its radius');
  }finally{models.Rock4=original;}
});

test('Warm bounded rubble misses inside the sphere skip settled triangle reads',()=>{
  const {Expedition}=require('./Underworld');
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds;
  let reads=0;
  const raw=new Float32Array([
    -.3,-1.6,.05,0,0,0,0,0,.3,-1.6,.05,0,0,0,0,0,0,-1.6,.65,0,0,0,0,0
  ]);
  const data=new Proxy(raw,{get(target,key){
    if(key!=='length')reads++;
    return target[key];
  }});
  const rock={p:{x:0,y:-1.6},z:.3,r2:4,meshes:[{data}]};
  const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[],kinRemains:[],time:0};
  const aim=()=>Expedition.prototype.openingKinAim.call(g);
  try{
    stone.kinRubbleBounds=()=>[rock];
    assert.equal(typeof aim(),'symbol');
    reads=0;
    for(let i=0;i<32;i++){
      g.p.yaw=.35+i*.01;
      assert.equal(aim(),null);
    }
    assert.equal(reads,0,'changed sphere-only misses should not read triangles');
    g.p.yaw=0;
    assert.equal(typeof aim(),'symbol');
    assert(reads>0,'a genuine re-aim must trace the mesh');
  }finally{stone.kinRubbleBounds=bounds;}
});

test('Opening rubble cache follows a replaced renderer sharing the same helper',()=>{
  const {Expedition}=require('./Underworld');
  const original=globalThis.MacarStone;
  const parts=[{data:new Float32Array([
    -.3,-1.6,.05,0,0,0,0,0,
     .3,-1.6,.05,0,0,0,0,0,
      0,-1.6,.65,0,0,0,0,0
  ])}];
  let builds=0;
  function shared(){builds++;return this.parts;}
  const present={...original,kinRubbleBounds:undefined,kinRubbleMeshes:shared,parts};
  const absent={...present,parts:[]};
  const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[],kinRemains:[],time:0};
  const aim=()=>Expedition.prototype.openingKinAim.call(g);
  try{
    globalThis.MacarStone=present;
    assert.equal(typeof aim(),'symbol');
    assert.equal(typeof aim(),'symbol');
    assert.equal(builds,1);
    globalThis.MacarStone=absent;
    assert.equal(aim(),null,'same ray must not reuse the prior renderer hit');
    assert.equal(aim(),null);
    assert.equal(builds,2);
    globalThis.MacarStone=present;
    g.p.yaw=.03;
    assert.equal(typeof aim(),'symbol','changed ray must rebuild for the restored renderer');
    assert.equal(builds,3);
  }finally{globalThis.MacarStone=original;}
});

test('Opening stand cache follows renderer, batch helper and model replacement',()=>{
  const original=globalThis.MacarStone,models=globalThis.MacarModels;
  const name='Candelabrum_tall',model=models[name];
  let builds=0;
  function shared(...args){
    const out=original.batches(...args),emit=out.model;
    out.model=(key,...rest)=>{if(key===name)builds++;return emit(key,...rest);};
    return out;
  }
  const first={...original,batches:shared},second={...first};
  const g=fresh();g.openingView=false;g.behindMacar=false;
  g.p.x=29.19442;g.p.y=62.40054;
  for(let tick=0;tick<120;tick++)g.tick(1/60,{});
  g.face(.009761036882645-g.p.yaw,-.35-g.p.pitch);
  try{
    globalThis.MacarStone=first;
    assert.equal(g.nearby()?.act,undefined);
    const count=builds;assert(count>0);
    assert.equal(g.nearby()?.act,undefined);assert.equal(builds,count);
    globalThis.MacarStone=second;
    assert.equal(g.nearby()?.act,undefined);assert.equal(builds,2*count);
    assert.equal(g.nearby()?.act,undefined);assert.equal(builds,2*count);
    second.batches=(...args)=>shared(...args);
    assert.equal(g.nearby()?.act,undefined);assert.equal(builds,3*count);
    assert.equal(g.nearby()?.act,undefined);assert.equal(builds,3*count);
    globalThis.MacarModels={...models,[name]:model.slice()};
    assert.equal(g.nearby()?.act,undefined);assert.equal(builds,4*count);
    assert.equal(g.nearby()?.act,undefined);assert.equal(builds,4*count);
  }finally{globalThis.MacarStone=original;globalThis.MacarModels=models;}
});


test('Settled kin cache follows renderer identity and draw replacement',()=>{
  const original=globalThis.MacarFigures;
  let draws=0;
  function shared(...args){
    draws++;
    return this.empty?[]:original.draw(...args);
  }
  const present={...original,draw:shared,empty:false};
  const absent={...present,empty:true};
  const g=fresh();g.openingView=true;g.face(-.43,.075);
  const aim=()=>g.openingKinAim()?.act;
  function check(provider,expected){
    globalThis.MacarFigures=provider;
    const before=draws;
    assert.equal(aim(),expected);
    assert(draws>before,'changed provider must rebuild settled meshes');
    const after=draws;
    assert.equal(aim(),expected);
    assert.equal(draws,after,'stable provider must reuse settled meshes');
  }
  try{
    check(present,'pordoom');
    check(absent,undefined);
    check(present,'pordoom');
    present.draw=()=>shared.apply(absent,[]);
    check(present,undefined);
    present.draw=shared;
    check(present,'pordoom');
  }finally{globalThis.MacarFigures=original;}
});


test('Opening bounded rubble cache follows batch and rock model replacement',()=>{
  const {Expedition}=require('./Underworld');
  const original=globalThis.MacarStone,models=globalThis.MacarModels;
  const parts=[{data:new Float32Array([
    -.3,-1.6,.05,0,0,0,0,0,.3,-1.6,.05,0,0,0,0,0,0,-1.6,.65,0,0,0,0,0
  ])}];
  let builds=0;
  const stone={...original,kinRubbleBounds:()=>{builds++;return [{p:{x:0,y:-1.6},z:.3,r2:4,r:1,yaw:0}];}};
  const full=()=>({model(){},finish:()=>globalThis.MacarModels.Rock4===models.Rock4?parts:[]});
  const empty=()=>({model(){},finish:()=>[]});
  const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[],kinRemains:[],time:0};
  const aim=()=>Expedition.prototype.openingKinAim.call(g);
  function check(expected,count){
    assert.equal(typeof aim()==='symbol',expected);
    assert.equal(typeof aim()==='symbol',expected);
    assert.equal(builds,count);
  }
  try{
    globalThis.MacarStone=stone;
    stone.batches=full;check(true,1);
    stone.batches=empty;check(false,2);
    stone.batches=full;check(true,3);
    globalThis.MacarModels={...models,Rock4:models.Rock4.slice()};check(false,4);
    globalThis.MacarModels=models;check(true,5);
  }finally{globalThis.MacarStone=original;globalThis.MacarModels=models;}
});


test('Opening rubble cache follows independent vertex and face buffer replacement',()=>{
  const {Expedition}=require('./Underworld');
  const original=globalThis.MacarStone,models=globalThis.MacarModels;
  const model=models.Rock4.slice(),vertices=model[1],faces=model[2];
  const parts=[{data:new Float32Array([
    -.3,-1.6,.05,0,0,0,0,0,.3,-1.6,.05,0,0,0,0,0,0,-1.6,.65,0,0,0,0,0
  ])}];
  let builds=0;
  const stone={...original,
    kinRubbleBounds:()=>{builds++;return [{p:{x:0,y:-1.6},z:.3,r2:4,r:1,yaw:0}];},
    batches:()=>({model(){},finish:()=>model[1]===vertices&&model[2]===faces?parts:[]})};
  const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[],kinRemains:[],time:0};
  const aim=()=>Expedition.prototype.openingKinAim.call(g);
  function check(expected,count){
    assert.equal(typeof aim()==='symbol',expected);
    assert.equal(typeof aim()==='symbol',expected);
    assert.equal(builds,count);
  }
  try{
    globalThis.MacarStone=stone;
    globalThis.MacarModels={...models,Rock4:model};
    check(true,1);
    model[2]=[];check(false,2);
    model[2]=faces;check(true,3);
    model[1]=[];check(false,4);
    model[1]=vertices;check(true,5);
  }finally{globalThis.MacarStone=original;globalThis.MacarModels=models;}
});


test('Opening kin-only aim stops when no unawakened brother remains in this room',()=>{
  const {Expedition}=require('./Underworld');
  const candle={act:'candle'};
  for(const [items,expected] of [
    [[],0],
    [[{x:0,y:10,ix:0,dormant:true,spent:true}],0],
    [[{x:0,y:10,ix:1,dormant:true}],0],
    [[{x:0,y:10,ix:0,dormant:true}],1]
  ]){
    let calls=0;
    const g={p:{x:0,y:0,yaw:0,pitch:-.1},s:{ix:0,n:1,focus:null},
      items,area:{props:[]},floor:{searched:[0]},world:{clear:()=>true},timers:{},
      openingKinAim(){calls++;return null;},hostile:()=>false,bonesInReach:()=>null,
      candleInReach:()=>candle,crystalInReach:()=>null};
    assert.equal(Expedition.prototype.nearby.call(g),candle);
    assert.equal(calls,expected);
  }
});

test('A fully awakened party no longer needs entrance kin geometry in either camera',()=>{
  const g=fresh();
  for(const member of g.s.party.slice(1))member.up=true;
  g.refresh();
  assert(!g.items.some(item=>item.ix===g.s.ix&&item.dormant&&!item.spent));
  const aim=g.openingKinAim;
  let calls=0;
  g.openingKinAim=function(...args){calls++;return aim.apply(this,args);};
  g.openingView=true;
  for(const rear of [false,true]){
    g.behindMacar=rear;
    for(const [yaw,pitch] of [[-.43,.075],[.12,-.06],[.39,-.02],[Math.PI,-.15]]){
      g.face(yaw-g.p.yaw,pitch-g.p.pitch);
      g.nearby();
    }
  }
  assert.equal(calls,0);
});

test('Framed kin selection measures the confirmed target once without extending reach',()=>{
  const {Expedition}=require('./Underworld');
  for(const distance of [3.349,3.35,3.351]){
    let reads=0,measuring=false,distant;
    const body={get x(){if(measuring)reads++;return 0;},
      y:-distance,ix:0,dormant:true,act:'pordoom'};
    const g={p:{x:0,y:0,yaw:0,pitch:-.1},s:{ix:0,n:1},
      items:[body],timers:{},world:{clear:()=>true},
      openingKinAim(){measuring=true;return body;}};
    const result=Expedition.prototype.nearby.call(g,b=>{distant=b;});
    assert.equal(result,distance<=3.35?body:null);
    assert.equal(distant,distance<=3.35?undefined:body);
    assert.equal(reads,1,'confirmed target distance should be measured once');
  }
});

test('Collinear kin aim retains the nearest identity and reuses scanned distances',()=>{
  const {Expedition}=require('./Underworld');
  for(const [distances,reachable] of [[[3,2],true],[[2,3],true],[[2,2],true],
      [[5,4],false],[[4,5],false],[[4,4],false]]){
    let reads=0,distant;
    const items=distances.map((d,i)=>({get x(){reads++;return 0;},y:-d,
      ix:0,dormant:true,act:i===0?'pordoom':'orbo'}));
    const g={p:{x:0,y:0,yaw:0,pitch:0},s:{ix:0,n:1,combat:true},
      items,timers:{},world:{clear:()=>true},openingKinAim:best=>best};
    const target=Expedition.prototype.nearby.call(g,b=>{distant=b;});
    const expected=items[distances[1]<distances[0]?1:0];
    assert.equal(target,reachable?expected:null);
    assert.equal(distant,reachable?undefined:expected);
    assert.equal(reads,reachable?5:4,'ties should not remeasure the prior item');
  }
});


test('Off-centre seal yields to distant kin using the scanned aim angle',()=>{
  const {Expedition}=require('./Underworld');
  for(const yaw of [0,.2,-.2]){
    let reads=0,distant;
    const seal={get x(){reads++;return .8;},y:0,ix:0,act:'panel'};
    const body={x:5*Math.sin(yaw),y:-5*Math.cos(yaw),ix:0,dormant:true,act:'orbo'};
    const g={p:{x:0,y:0,yaw,pitch:0},s:{ix:0,n:1,combat:true},
      items:[seal,body],timers:{},world:{clear:()=>true},openingKinAim:()=>null};
    assert.equal(Expedition.prototype.nearby.call(g,b=>{distant=b;}),null);
    assert.equal(distant,body);
    assert.equal(reads,2,'seal coordinates should only be read for the initial range and angle');
  }
});


test('Distant crystal defers a dig only for an eligible visible sightline, without repeating the angle',()=>{
  const {Expedition}=require('./Underworld');
  for(const [x,remote,visible,keepDig,expectedReads,expectedSights] of [
    [.4,true,true,false,2,1],
    [.6,true,true,true,2,0],
    [.4,false,true,true,0,0],
    [.4,true,false,true,2,1]
  ]){
    let reads=0,sights=0;
    const dig={x:.4,y:-1,ix:0,act:'dig'};
    const crystal={get x(){reads++;return x;},y:-4};
    const g={p:{x:0,y:0,yaw:0,pitch:-.1},s:{ix:0,n:1},
      items:[dig],area:{props:[],crystals:[crystal]},floor:{},timers:{},
      world:{clear:()=>true},aimedDistantProp:()=>remote,
      sightsStone(obj,offset,lo,hi){
        assert.equal(obj,crystal);
        assert(Math.abs(offset-Math.atan2(x,4))<1e-12);
        assert.equal(lo,0);assert.equal(hi,1.5);
        sights++;return visible;
      },
      interactionGuarded:()=>false,approach:()=>false,aimedAtSolid:()=>false};
    assert.equal(Expedition.prototype.nearby.call(g),keepDig?dig:null);
    assert.equal(sights,expectedSights);
    assert.equal(reads,expectedReads);
  }
});

test('Rendered settled kin snapshots do not mutate or cross detail levels',()=>{
  const figures=globalThis.MacarFigures;
  const body={art:'orbo',x:3,y:-2,z:0,size:1.54,h:1.54,yaw:.65,
    burialYaw:-2.2,fallDir:.65,fallenAt:-2};
  assert.equal(figures.copySettledKin(body,0,0,body.yaw,false),null);
  const drawn=figures.draw(body,0,0,false,body.yaw,false);
  const snapshot=figures.copySettledKin(body,0,0,body.yaw,false);
  assert(snapshot);
  assert.deepEqual(snapshot.map(p=>p.data),drawn.map(p=>p.data));
  assert.notEqual(snapshot[0].data,drawn[0].data);
  assert.equal(figures.copySettledKin(body,0,0,body.yaw,true),null);
  body.x+=1;
  assert.equal(figures.copySettledKin(body,0,0,body.yaw,false),null);
  const original=snapshot[0].data.slice();
  figures.draw(body,0,0,false,body.yaw,false);
  assert.deepEqual(snapshot[0].data,original);
  body.risingAt=0;
  assert.equal(figures.copySettledKin(body,0,0,body.yaw,false),null);
});
test('A rendered high-detail miss avoids a new low-detail mesh across turns',()=>{
  const {Expedition}=require('./Underworld');
  const figures=globalThis.MacarFigures,copy=figures.copySettledKin;
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds;
  const body={origin:1,art:'orbo',x:3,y:-2,z:0,size:1.54,h:1.54,yaw:.65,
    burialYaw:-2.2,fallDir:.65,fallenAt:-2,dormant:true,ix:0,act:'orbo'};
  const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[body],kinRemains:[body],time:0};
  figures.draw(body,0,0,false,body.yaw,false);
  const details=[];
  try{
    figures.copySettledKin=(...args)=>{details.push(args[4]);return copy(...args);};
    stone.kinRubbleBounds=()=>[];
    assert.equal(Expedition.prototype.openingKinAim.call(g),null);
    assert.deepEqual(details,[],'off-box ray must not snapshot the rendered stream');
    assert.equal(Expedition.prototype.openingKinAim.call(g),null);
    assert.deepEqual(details,[],'unchanged ray must keep the cached miss');
    g.p.yaw=-.2;
    assert.equal(Expedition.prototype.openingKinAim.call(g),null);
    assert.deepEqual(details,[],'turning outside the rendered box must not snapshot');
    // A ray through the actual rendered box still uses the exact triangles.
    const box=figures.settledKinBounds(body,0,0,body.yaw,false);
    const centre=box.lo.map((v,i)=>(v+box.hi[i])*.5);
    g.p.yaw=Math.atan2(centre[0],-centre[1]);
    g.p.pitch=Math.atan2(centre[2]-g.eyeZ,Math.hypot(centre[0],centre[1]));
    Expedition.prototype.openingKinAim.call(g);
    assert.equal(details[0],false,'a possible rendered hit must use the full mesh');
  }finally{figures.copySettledKin=copy;stone.kinRubbleBounds=bounds;}
});

test('Settled kin skips disjoint material batches without losing a later hit',()=>{
  const {Expedition}=require('./Underworld');
  const figures=globalThis.MacarFigures,draw=figures.draw;
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds;
  let reads=0;
  function triangle(x){
    return new Float32Array([
      x-.3,-1.6,.05,0,0,0,0,0,
      x+.3,-1.6,.05,0,0,0,0,0,
      x,-1.6,.65,0,0,0,0,0
    ]);
  }
  const side=new Proxy(triangle(.9),{get(target,key){
    if(key==='length')return target.length;
    reads++;
    return target[key];
  }});
  const body={origin:1,x:0,y:-1.8,z:0,burialYaw:0,size:1.54,dormant:true,ix:0,act:'pordoom'};
  const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[body],kinRemains:[body],time:0};
  const aim=()=>Expedition.prototype.openingKinAim.call(g);
  try{
    figures.draw=()=>[{data:triangle(0)},{data:side}];
    stone.kinRubbleBounds=()=>[];
    assert.equal(aim(),body);
    const first=reads;
    assert(first>0,'bounds must read the material once');
    g.p.yaw=.03;
    assert.equal(aim(),body);
    assert.equal(reads,first,'off-ray material triangles must not be read again');
    g.p.yaw=.51;
    assert.equal(aim(),body);
    assert(reads>first,'a new sightline must still trace that material');
  }finally{figures.draw=draw;stone.kinRubbleBounds=bounds;}
});

test('Settled kin skips materials behind a confirmed hit but retains later closer hits',()=>{
  const {Expedition}=require('./Underworld');
  const figures=globalThis.MacarFigures,draw=figures.draw;
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds;
  function triangle(y,x=0,w=.3){
    return new Float32Array([
      x-w,y,.05,0,0,0,0,0,
      x+w,y,.05,0,0,0,0,0,
      x,y,.65,0,0,0,0,0
    ]);
  }
  try{
    stone.kinRubbleBounds=()=>[];
    for(const reverse of [false,true]){
      let reads=0;
      const far=new Proxy(triangle(-2.3,.15,.85),{get(target,key){
        if(key==='length')return target.length;
        reads++;
        return target[key];
      }});
      const parts=[{data:triangle(-1.6)},{data:far}];
      if(reverse)parts.reverse();
      figures.draw=()=>parts;
      const body={origin:1,x:0,y:-1.8,z:0,burialYaw:0,size:1.54,dormant:true,ix:0,act:'pordoom'};
      const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
        area:{props:[]},world:{clear:()=>true},items:[body],kinRemains:[body],time:0};
      const aim=()=>Expedition.prototype.openingKinAim.call(g);
      assert.equal(aim(),body);
      const first=reads;
      assert(first>0,'the bounds must inspect the far material');
      g.p.yaw=.03;
      assert.equal(aim(),body);
      if(!reverse)assert.equal(reads,first,'a material behind a confirmed hit must not be traced again');
      else assert(reads>first,'the far material may be encountered first');
      const second=reads;
      g.p.yaw=.25;
      assert.equal(aim(),body);
      assert(reads>second,'when the nearer material misses, the farther material can still be selected');
    }
  }finally{figures.draw=draw;stone.kinRubbleBounds=bounds;}
});


test('Settled kin mesh scans read each immutable stream length only once per pass',()=>{
  const {Expedition}=require('./Underworld');
  const figures=globalThis.MacarFigures,draw=figures.draw;
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds;
  let lengthReads=0;
  const vertices=new Float32Array(24*32);
  for(let i=0;i<vertices.length;i+=24)vertices.set([
    -.3,-1.6,.05,0,0,0,0,0,.3,-1.6,.05,0,0,0,0,0,0,-1.6,.65,0,0,0,0,0
  ],i);
  const data=new Proxy(vertices,{get(target,key){
    if(key==='length')lengthReads++;
    return target[key];
  }});
  const body={origin:1,x:0,y:-1.8,z:0,burialYaw:0,size:1.54,dormant:true,ix:0,act:'pordoom'};
  const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:0,pitch:.1},eyeZ:.1,
    area:{props:[]},world:{clear:()=>true},items:[body],kinRemains:[body],time:0};
  try{
    figures.draw=()=>[{data}];
    stone.kinRubbleBounds=()=>[];
    assert.equal(Expedition.prototype.openingKinAim.call(g),body);
    assert(lengthReads<=8,'mesh length must not be reread per vertex or triangle');
  }finally{figures.draw=draw;stone.kinRubbleBounds=bounds;}
});

test('Settled rubble behind a nearer hit avoids redundant triangle reads',()=>{
  const {Expedition}=require('./Underworld');
  const stone=globalThis.MacarStone,bounds=stone.kinRubbleBounds;
  function triangle(y,w){
    return new Float32Array([
      -w,y,.05,0,0,0,0,0,w,y,.05,0,0,0,0,0,0,y,.65,0,0,0,0,0
    ]);
  }
  try{
    for(const reverse of [false,true]){
      let reads=0;
      const data=new Proxy(triangle(-2.3,1.5),{get(target,key){
        if(key!=='length')reads++;
        return target[key];
      }});
      // Wide conservative spheres overlap, so only the settled mesh bounds
      // can reject the distant rock after the nearer triangle is confirmed.
      const rocks=[
        {p:{x:0,y:-1.6},z:.3,r2:4,meshes:[{data:triangle(-1.6,.3)}]},
        {p:{x:0,y:-2.3},z:.3,r2:4,meshes:[{data}]}
      ];
      if(reverse)rocks.reverse();
      stone.kinRubbleBounds=()=>rocks;
      const g={s:{n:1,ix:0},p:{x:0,y:0,yaw:.25,pitch:.1},eyeZ:.1,
        area:{props:[]},world:{clear:()=>true},items:[],kinRemains:[],time:0};
      const aim=()=>Expedition.prototype.openingKinAim.call(g);
      assert.equal(typeof aim(),'symbol');
      assert(reads>0,'initial miss of the near triangle must trace the far rock');
      g.p.yaw=0;
      const first=reads;
      assert.equal(typeof aim(),'symbol');
      if(!reverse)assert.equal(reads,first,'far rock must not be traced behind the confirmed near hit');
      else assert(reads>first,'far rock may be visited first');
      const second=reads;
      g.p.yaw=.25;
      assert.equal(typeof aim(),'symbol');
      assert(reads>second,'turning past the near rock must still trace the far rock');
    }
  }finally{stone.kinRubbleBounds=bounds;}
});

test('Unique settled vertex bounds contain every rendered kin triangle and follow pose changes',()=>{
  const figures=globalThis.MacarFigures;
  for(const art of ['pordoom','orbo','fendur','talpor']){
    const body={art,x:3,y:-2,z:.1,size:1.54,h:1.54,yaw:.65,
      burialYaw:-2.2,fallDir:.65,fallenAt:-2};
    for(const low of [false,true]){
      assert.equal(figures.settledKinBounds(body,body.z,0,body.yaw,low),null);
      const batches=figures.draw(body,body.z,0,false,body.yaw,low);
      const box=figures.settledKinBounds(body,body.z,0,body.yaw,low);
      assert(box,'settled rendered actor must expose a conservative box');
      assert.equal(figures.settledKinBounds(body,body.z,1,body.yaw,low),box);
      for(const {data} of batches)for(let i=0;i<data.length;i+=8)
        for(let axis=0;axis<3;axis++)
          assert(data[i+axis]>=box.lo[axis]&&data[i+axis]<=box.hi[axis],art+' bounds');
      assert.equal(figures.settledKinBounds(body,body.z,0,body.yaw,!low),null);
      body.x+=.25;
      assert.equal(figures.settledKinBounds(body,body.z,0,body.yaw,low),null);
      figures.draw(body,body.z,0,false,body.yaw,low);
      const moved=figures.settledKinBounds(body,body.z,0,body.yaw,low);
      assert.notEqual(moved,box);
      assert(moved.lo[0]>box.lo[0]&&moved.hi[0]>box.hi[0]);
      body.risingAt=0;
      assert.equal(figures.settledKinBounds(body,body.z,0,body.yaw,low),null);
      delete body.risingAt;
    }
  }
});
