'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

const cases=[
  [6,5,0,31.35,34.97],[6,5,1,32.85,35.51],
  [6,9,0,47.47,19.37],[6,9,1,48.83,19.87],
  [9,6,0,-.60,19.16],[9,6,1,.85,19.69],
  [10,5,0,-.32,19.96],[10,5,1,.81,20.51],
];
for(const [floor,ix,side,x,y] of cases){
  test('Drawing rune '+side+' leaves the rear plate armed on floor '+floor+' in room '+ix,()=>{
    const g=new Expedition(book,null,()=>.5);
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    g.passUnseen(ix);
    const bowl=g.area.props.filter(o=>o.brazier)[side],plate=g.area.trap;
    Object.assign(g.p,{x,y,yaw:bearing({x,y},bowl)});
    assert(g.world.free(x,y,.29)&&g.canReachProp(bowl));
    assert(dist(g.p,plate)>.68&&dist(g.p,plate)<.96);
    g.s.focus=3;
    assert.equal(g.nearby().act,'trap');
    // A deliberate look into the coals should never disarm a rear plate.
    g.p.pitch=Math.atan2(g.area.z+1.34-g.eyeZ,dist(g.p,bowl));
    assert.ok(g.aimedAtBowl(bowl,0,1.18));
    assert.equal(g.nearby(),null);
    g.command('use');
    assert.equal(g.message,'Runes full.');
    assert.ok(!g.floor.traps[ix]);
    g.p.pitch=0;
    g.s.focus=1;
    g.p.yaw+=.2;
    assert.equal(g.nearby().act,'trap');
    g.p.yaw=bearing(g.p,bowl);
    assert.equal(g.nearby().act,'brazier');
    const hp=g.s.party[0].hp;
    g.command('use');
    assert.equal(g.s.focus,2);
    assert.equal(g.s.party[0].hp,hp);
    assert(!g.floor.traps[ix]);
    assert.equal(g.nearby().act,'trap');
    g.p.yaw=bearing(g.p,plate);
    g.command('use');
    assert(g.floor.traps[ix]);
  });
}

for(const [index,x,y] of [[0,.60,28.31],[1,.75,28.11]]){
  test('Search Xorn West barrel '+index+' without attempting to disarm the plate',()=>{
    const g=new Expedition(book,null,()=>.5);
    for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=4;
    g.passUnseen(4);
    const barrel=g.area.props.filter(o=>o.name==='Barrel')[index],plate=g.area.trap;
    Object.assign(g.p,{x,y,yaw:bearing({x,y},plate)});
    assert(g.world.free(x,y,.29)&&dist(g.p,plate)>.68);
    assert.equal(g.nearby().act,'trap');
    g.p.yaw=bearing(g.p,barrel);
    assert(g.canReachProp(barrel));
    assert.equal(g.nearby().act,'barrel');
    g.command('use');
    assert(g.floor.searched.includes(4));
    assert(!g.floor.traps[4]);
    assert.equal(g.nearby().act,'trap');
    const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>.5);
    assert.equal(restored.nearby().act,'trap');
    restored.command('use');
    assert(restored.floor.traps[4]);
  });
}

for(const mode of ['hostile','combat','cleared']){
  test('Wolf Den plate and mound beside Macar · '+mode,()=>{
    const g=new Expedition(book,null,()=>.5);
    for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
    const ix=g.s.ix=11;
    const plate=g.area.trap,mound=g.items.find(o=>o.ix===ix&&o.act==='dig');
    if(mode==='combat')g.alert(ix);
    if(mode==='cleared')g.passUnseen(ix);
    assert.equal(!!g.s.combat,mode==='combat');
    assert.equal(g.hostile(g.room),mode!=='cleared');
    const aim=(x,y,near,far)=>{
      Object.assign(g.p,{x,y,yaw:bearing({x,y},far)});
      assert(g.world.free(x,y,.29)&&g.world.clear(g.p,far)&&g.world.clear(g.p,near));
      assert(dist(g.p,near)>.68&&dist(g.p,near)<.96&&dist(g.p,far)<2.7);
      const side=Math.acos(Math.cos(g.p.yaw-bearing(g.p,near)));
      assert(side>.67&&side<Math.PI/2);
    };
    // Keep the nearer plate when both are ahead and the mound is targeted.
    aim(.7,20.07,plate,mound);
    assert.equal(g.nearby()?.act,'trap');
    g.p.yaw=bearing(g.p,plate);
    assert.equal(g.nearby()?.act,'trap');
    // Direct plate aim works even while the nearer mound is guarded.
    aim(.65,17.25,mound,plate);
    assert.equal(g.nearby()?.act,'trap');
    assert(!g.floor.traps[ix]);
    g.command('use');
    assert(g.floor.traps[ix]);
    assert(!g.floor.dig);
  });
}

for(const [floor,ix,x,y,offset,side] of [
  [2,13,48.75,51.01,0,'forward'],
  [2,13,48.25,50.63,0,'side'],
  [3,8,63.61,20.35,-.14,'rear']
])test('Distant bones leave the '+side+' plate armed',()=>{
  const g=new Expedition(book,null,()=>.5);
  for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=ix;
  g.passUnseen(ix);
  const pile=g.area.props.find(o=>o.name==='Bones'),plate=g.area.trap;
  Object.assign(g.p,{x,y,yaw:bearing({x,y},pile)+offset,pitch:0});
  assert(g.world.free(x,y,.33)&&dist(g.p,plate)>.68);
  const turn=Math.acos(Math.cos(bearing(g.p,plate)-g.p.yaw));
  assert.equal(turn<.67?'forward':turn<Math.PI/2?'side':'rear',side);
  assert.equal(g.nearby()?.act,'trap');
  g.p.pitch=Math.atan2(g.area.z+pile.h/2-g.eyeZ,dist(g.p,pile));
  assert(g.distantBones()&&!g.approach());
  const hp=g.s.party[0].hp;
  g.roll=()=>1;
  g.command('use');
  assert.equal(g.s.party[0].hp,hp);
  assert(!g.floor.traps[ix]);
  g.p.yaw=bearing(g.p,plate);
  assert.equal(g.nearby()?.act,'trap');
  g.roll=()=>20;
  g.command('use');
  assert(g.floor.traps[ix]);
  assert.equal(g.s.party[0].hp,hp);
});

test('Aiming over the Sacked Den plate leaves it armed',()=>{
  const g=new Expedition(book,null,()=>.5);
  g.floor.lever=true;g.travel(2);
  g.s.ix=13;g.passUnseen(13);
  const pile=g.area.props.find(o=>o.name==='Bones'),plate=g.area.trap;
  Object.assign(g.p,{x:49,y:51.8,pitch:0});
  g.p.yaw=bearing(g.p,pile);
  assert(g.world.free(49,51.8,.33)&&dist(g.p,plate)>.68);
  assert(Math.abs(bearing(g.p,plate)-g.p.yaw)<.15);
  assert.equal(g.nearby()?.act,'trap');
  g.p.pitch=Math.atan2(g.area.z+pile.h/2-g.eyeZ,dist(g.p,pile));
  assert(g.distantBones()&&!g.approach());
  const hp=g.s.party[0].hp;
  g.roll=()=>1;
  g.command('use');
  assert.equal(g.s.party[0].hp,hp);
  assert(!g.floor.traps[13]);
  g.p.pitch=Math.atan2(g.area.z+.13-g.eyeZ,dist(g.p,plate));
  assert(!g.distantBones());
  assert.equal(g.nearby()?.act,'trap');
  g.roll=()=>20;
  g.command('use');
  assert(g.floor.traps[13]);
  assert.equal(g.s.party[0].hp,hp);
});
