'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
require('./SkinWolf');
require('./Creatures');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

test('Wolf takes off once and meets the guard at the top of its pounce',()=>{
  const g=new Expedition(book,null,()=>.91);
  g.mobs=[];
  g.spawn(0,['wolf'],false);
  g.alert(0);
  const [m]=g.mobs;
  Object.assign(m,{x:g.p.x,y:g.p.y-1.6,yaw:Math.PI,cd:0});
  g.think(m,.01);
  assert.equal(m.attack,'Pounce');
  function pose(wind,recovery,quiet=false){
    Object.assign(m,{wind,recovery});
    const {data}=MacarCreatures.draw(m,0,0,quiet,m.yaw);
    let foot=Infinity;
    for(let i=2;i<data.length;i+=8)foot=Math.min(foot,data[i]);
    return {foot,bite:m.muzzle.z};
  }
  const rest=pose(0,0,true);
  assert.ok(pose(m.duration*.55,0).foot<.02,'Crouch stays grounded');
  const strike=pose(0,.46);
  assert.ok(strike.bite>1.25&&strike.bite<1.46,'Bite comes up just below eye level');
  assert.ok(strike.foot>.4);
  const last=pose(.001,0);
  assert.ok(Math.abs(last.bite-strike.bite)<.01,'Continuous into contact');
  for(const outcome of ['hit','block','parry','miss','dodge','ward']){
    m.outcome=outcome;
    assert.deepEqual(pose(0,.46,true),rest,'Reduced motion holds the resting pose');
    assert.ok(pose(0,.41).bite>1.28,'Muzzle still visible 50 ms after contact');
    let previous=strike.foot;
    for(let i=1;i<=23;i++){
      const {foot}=pose(0,(23-i)*.02);
      assert.ok(foot<=previous+.015&&foot>-.03,outcome+' stays grounded after landing');
      previous=foot;
    }
    assert.ok(Math.abs(previous)<.02);
  }
});

for(const outcome of ['hit','block','parry'])test('Wolf muzzle stays in view for 100 ms after a '+outcome,()=>{
  const g=new Expedition(book,null,()=>.85);
  g.mobs=[];
  g.spawn(0,['wolf'],false);
  g.s.scout=0;
  g.alert(0);
  const [m]=g.mobs;
  const x=g.p.x,y=g.p.y-1.6;
  Object.assign(m,{x,y,sx:x,sy:y,yaw:Math.PI,cd:0});
  Object.assign(g.p,{yaw:0,pitch:0});
  g.think(m,.01);
  assert.equal(m.attack,'Pounce');
  assert.equal(m.duration,.52);
  const hp=g.s.party[0].hp;
  const draw=quiet=>MacarCreatures.draw(m,.015,g.time,quiet,m.yaw,1.6,Math.PI);
  const rest=draw(true).data.slice();
  let previous;
  for(let tick=1;tick<=97;tick++){
    g.tick(.01,{block:outcome==='block'||outcome==='parry'&&m.wind<.15});
    if(tick<52){
      assert.ok(m.wind>0);
      continue;
    }
    assert.equal(m.outcome,outcome);
    assert.equal(hp-g.s.party[0].hp,{hit:6,block:2,parry:0}[outcome]);
    assert.ok(Math.abs(m.recovery-(98-tick)*.01)<1e-8);
    draw(false);
    const {x,y,z}=m.muzzle;
    if(previous)assert.ok(Math.hypot(x-previous.x,y-previous.y,z-previous.z)<.11,
      'Continuous recoil at '+(tick-52)*10+' ms');
    previous={x,y,z};
    if(tick>62)continue;
    // Project the actual nose and the inset card separately. A cached
    // burst can still look centred after the head leaves the screen.
    const pitch=g.timers.hurt*.062;
    for(const push of outcome==='hit'?[0,.05/.925]:[0]){
      const forward=g.p.y-y-push,height=z-g.eyeZ;
      const depth=forward*Math.cos(pitch)+height*Math.sin(pitch);
      const screenY=.5-.87*(height*Math.cos(pitch)-forward*Math.sin(pitch))/depth;
      assert.ok(depth>0&&screenY>.25&&screenY<.75,'Bite at '+(tick-52)*10+' ms: '+screenY);
    }
    assert.deepEqual(draw(true).data,rest,'Reduced motion keeps the idle mesh');
  }
});
