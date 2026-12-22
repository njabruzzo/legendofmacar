'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function atStand(pose={x:29.22,y:61.38,yaw:0}){
  const g=new Expedition(book,null,()=>.5);
  Object.assign(g.p,pose);
  assert(g.world.free(g.p.x,g.p.y,.29));
  const stand=g.area.props.find(p=>p.name==='Candelabrum_tall');
  assert(g.canReachProp(stand));
  assert.ok(Math.abs(bearing(g.p,stand)-g.p.yaw)<1e-12);
  return g;
}

const northOfStand={x:30,y:59,yaw:-3*Math.PI/4};
for(const [position,pose] of [
  ['in front of',northOfStand],
  ['behind', {x:29.22,y:61.38,yaw:0}],
  ['beside', {x:30.3,y:61.9,yaw:-0.47116626431311115}]
]){
  test('Aimed entrance candle leaves Fendur asleep '+position+' Macar until he turns',()=>{
    const g=atStand(pose),body=g.items.find(o=>o.act==='fendur');
    assert.equal(g.nearby()?.label,'Read the flames');
    g.command('use');
    assert.deepEqual(g.fx.candle,{ix:6});
    assert.equal(g.allies,0);
    assert(!g.s.party[2].up);
    assert(body.dormant);
    g.face(bearing(g.p,body)-g.p.yaw);
    assert.equal(g.nearby(),body);
    g.command('use');
    assert(g.s.party[2].up);
    assert.equal(g.revivals[0].art,'fendur');
  });
}

test('Turning from the stand toward Fendur restores assisted awakening outside direct aim',()=>{
  const g=atStand(northOfStand),body=g.items.find(o=>o.act==='fendur');
  g.face(-.149);
  assert.equal(g.nearby()?.act,'candle');
  g.face(-.002);
  assert.equal(g.nearby(),body);
});

test('A nearby candle and distant Talpor share the aim cone but respect the closer aim',()=>{
  const g=atStand({x:27.3,y:58.5,yaw:Math.atan2(1.92,-1.28)});
  const talpor=g.items.find(o=>o.act==='talpor');
  let distant;
  const target=()=>g.nearby(body=>{distant=body;});
  assert.equal(target()?.label,'Read the flames');
  assert.equal(distant,undefined);
  g.command('use');
  assert.deepEqual(g.fx.candle,{ix:6});
  // At the midpoint preserve the approach hint, then aim directly at Talpor.
  g.face((bearing(g.p,talpor)-g.p.yaw)/2);
  assert.equal(target(),null);
  assert.equal(distant,talpor);
  distant=undefined;
  g.face(bearing(g.p,talpor)-g.p.yaw);
  assert(g.canReachProp(g.area.props.find(o=>o.name==='Candelabrum_tall')));
  assert.equal(target(),null);
  assert.equal(distant,talpor);
  g.command('use');
  assert.equal(g.fx.candle,undefined);
  assert.equal(g.allies,0);
});

test('Off-axis candle keeps the close brother available',()=>{
  const g=atStand();
  g.face(.2);
  assert.equal(g.nearby()?.act,'fendur');
});

for(const danger of ['combat','hostile room']){
  test('Aiming at the entrance candle during '+danger+' grants no clue or awakening',()=>{
    const g=atStand();
    if(danger==='combat')g.s.combat={round:1};
    else {
      g.room.foes=['orc'];
      assert(g.hostile(g.room));
    }
    assert.notEqual(g.nearby()?.act,'candle');
    g.command('use');
    assert.equal(g.fx.candle,undefined);
    assert.equal(g.allies,0);
  });
}
