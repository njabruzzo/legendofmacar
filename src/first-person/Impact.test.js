'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
require('./Figures');
require('./SkinWolf');
require('./Creatures');
const {Expedition,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
function duel(key='orc'){
  const g=new Expedition(book,null,()=>.91);
  g.mobs=[];g.spawn(0,[key],false);g.s.scout=0;g.alert(0);
  const [m]=g.mobs,x=g.p.x,y=g.p.y-(key==='wolf'?1.6:1.95);
  Object.assign(m,{x,y,sx:x,sy:y,cd:0,yaw:Math.PI});
  g.think(m,.01);
  return [g,m];
}
// Advice must account for the cost of the suggested defense.
{
  const [g]=duel();
  const front={sector:0,guardable:true,attack:'Sweep',seconds:.1};
  // Non-guardable attacks still require a paid dodge; frontal spell blocks
  // now have their own exact-arc coverage in BoltGuard.test.js.
  for(const threat of [{...front,spell:true,sector:4,guardable:false},{...front,sector:4,guardable:false}]){
    g.p.stamina=21;
    assert.equal(g.defenseHint(threat),'Step clear');
    g.dodge();
    assert.equal(g.timers.evade,0);
    g.p.stamina=22;
    assert.equal(g.defenseHint(threat),'Dodge');
  }
  g.p.stamina=10;
  assert.equal(g.defenseHint(front),'Block');
  const slam={...front,attack:'Slam'};
  assert.equal(g.defenseHint(slam),'Step clear');
  g.guarding=true;
  g.timers.parry=.2;
  assert.equal(g.defenseHint(slam),'Parry');
  assert.equal(g.defenseHint({...slam,seconds:.3}),'Step clear');
}
// Hold past the parry window. Only a paid block can mitigate the
// impact, restore a rune and trigger the attacker's reset step.
for(const [key,cost] of [['orc',24],['goblin',10]]){
  for(const paid of [false,true]){
    const [g,m]=duel(key);
    g.s.focus=0;
    g.p.stamina=paid?cost:cost-1;
    g.roll=()=>20;
    g.dice=()=>10;
    const hp=g.s.party[0].hp;
    while(m.wind)g.tick(1/60,{block:true});
    assert.equal(m.outcome,paid?'block':'hit',key+' guard outcome');
    assert.equal(hp-g.s.party[0].hp,paid?3:10);
    assert.equal(g.s.focus,paid?1:0);
    assert.equal(!!g.fx.block,paid);
    assert.equal(!!m.resetStep,paid);
    assert.equal(!!g.timers.stun,!paid);
    if(!paid){
      assert.equal(g.message,'Guard broken');
      assert(!g.guarding);
    }
  }
}
for(const hz of [30,60,90]){
  for(const [key,outcome] of [['orc','miss'],['wolf','miss'],['goblin','hit']]){
    const [g,m]=duel(key);
    // Step around the committed line without leaving melee range.
    const angle=.68,d=dist(m,g.p);
    g.p.x=m.x+d*Math.sin(angle);g.p.y=m.y+d*Math.cos(angle);
    while(m.wind)g.tick(1/hz);
    assert.equal(m.outcome,outcome);
    assert.equal(m.hits,1);
    assert.equal(g.company.length,0);
  }
  const [g,m]=duel();
  const origin={x:m.x,y:m.y};
  while(m.wind)g.tick(1/hz,{block:m.wind<.15});
  assert.equal(m.outcome,'parry');
  assert.equal(g.s.party[0].hp,g.s.party[0].max);
  while(m.stagger>1/hz||m.recovery>1/hz){
    g.tick(1/hz);
    assert.equal(dist(m,origin),0,'Repositioned before recovery');
  }
  for(let i=0;i<hz*.51;i++)g.tick(1/hz);
  assert(g.world.free(m.x,m.y,.35));
  assert(Math.abs(m.x-origin.x)>.35,'Denied attack must change approach');
  assert.equal(m.hits,1);
}
{
  const [g,m]=duel();
  const {pose}=MacarFigures;
  m.wind=m.duration*.4;
  assert(pose(m,0,false).joints[5][0]>1,'Lift striking arm toward the player');
  m.wind=0;m.recovery=.31;
  MacarFigures.draw(m,0,0,false,m.yaw);
  const at=MacarFigures.contact(m);
  assert(Object.values(at).every(Number.isFinite)&&at.z>0);
  m.recovery=.23;MacarFigures.draw(m,0,0,false,m.yaw);
  assert.notDeepEqual(at,MacarFigures.contact(m));
  const sample=(outcome,quiet=false)=>pose({...m,outcome},1,quiet).joints;
  assert.notDeepEqual(sample('parry'),sample('hit'));
  assert.notDeepEqual(sample('miss'),sample('block'));
  assert.deepEqual(sample('parry',true),sample('miss',true));
  g.recoil(m,{x:m.x+1,y:m.y},4);const side=m.hitSide;
  g.recoil(m,{x:m.x-1,y:m.y},4);assert.equal(m.hitSide,-side);
  assert.doesNotThrow(()=>JSON.stringify(g.s));
}
{
  const [g,m]=duel('wolf');
  for(let i=0;i<=30;i++){
    m.wind=m.duration*(1-i/30);m.recovery=i===30?.46:0;
    const data=MacarCreatures.draw(m,0,0,false,m.yaw).data;
    for(let j=1;j<data.length;j+=8)assert(g.p.y-data[j]>.52,'Wolf crossed the camera');
  }
}
console.log('Attack arcs, solo parry, footwork, mirrored recoil, reduced motion and pounce clearance passed');
