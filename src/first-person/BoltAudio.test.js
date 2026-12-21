'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
require('./Adventure.test');
const {Expedition,bearing,clamp}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const source=require('node:fs').readFileSync(require.resolve('./Play'),'utf8');
const helpers=['releaseCue','mix','noise','needsRetry','event'].map(name=>{
  const start=source.indexOf('  function '+name+'(');
  const end=source.indexOf('\n  function ',start+1);
  assert.ok(start>0&&end>start);
  return source.slice(start,end);
}).join('\n');

function shot(side,range=1){
  const x=Math.sin(side),y=-Math.cos(side);
  // Caster moved to the opposite side after launch.
  return {x:x*range,y:y*range,z:1,vx:-5.5*x,vy:-5.5*y,life:1,
    owner:{x:-3*x,y:-3*y,name:'Shaman',key:'shaman',damage:'1d6'}};
}
function listen(shots,{yaw=0,guard=false,parry=0,cover=false,sound=true,effects=85,quiet=false,slam=false,maul=null,area=null}={}){
  const g=new Expedition(book,null,()=>.95);
  Object.assign(g.p,{x:0,y:0,yaw});g.fx={};g.guarding=guard;g.timers.parry=parry;
  g.world={floorAt:()=>0,free:()=>true,clear:()=>!cover};g.shots=shots;
  if(slam)g.fx.impact={x:1,y:0,attack:'Slam'};
  g.projectiles(.2);
  if(maul)Object.assign(g.fx,maul);
  if(area){
    const [cue,field,point]=area;
    g.fx[cue]=true;
    Object.defineProperty(g,field,{value:point});
  }
  const pans=[];
  function node(){
    return {gain:{setTargetAtTime(value){this.value=value;},setValueAtTime(){},
      linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},frequency:{},pan:{},
      connect(to){this.target=to;return to;},start(){},stop(){}};
  }
  const bus=node(),levels={music:72,ambience:65,effects};
  const ctx={g,clamp,bearing,document:{hidden:false},opts:{sound,quiet,levels},grain:{},master:node(),channels:levels,
    buses:{effects:bus,music:node(),ambience:node()},
    sound:{currentTime:0,createBufferSource:node,createGain:node,createBiquadFilter:node,
      createStereoPanner(){const p=node();pans.push(p);return p;}},
    saveId:'test',notify(){},store(){},play(){},chime(){}};
  vm.runInNewContext(helpers+'\nmix();event();',ctx);
  for(const p of pans)assert.equal(p.target,bus,'Use effects volume, not music or ambience');
  assert.equal(bus.gain.value,effects/100);
  return pans.map(p=>p.pan.value);
}
for(const side of [-1,1])for(const defense of [{},{guard:true},{guard:true,parry:.22}]){
  const pans=listen([shot(side)],{...defense,quiet:true});
  assert.equal(pans.length,1);
  assert.ok(Math.abs(pans[0]-Math.sin(side))<1e-8,'Use the flight path, even on a parry');
}
assert.deepEqual(listen([shot(0)],{yaw:Math.PI/2}),[-1]);
assert.deepEqual(listen([shot(0)],{sound:false}),[]);
assert.deepEqual(listen([shot(0)],{cover:true}),[]);
assert.deepEqual(listen([shot(0,3)]),[],'No cue before impact');
assert.deepEqual(listen([shot(Math.PI/2,1.3),shot(-Math.PI/2)]),[-1],'First arrival per tick');
assert.deepEqual(listen([shot(-Math.PI/2)],{slam:true}),[1,-1],'Distinct cues for melee and projectile');
listen([shot(0)],{effects:0});
console.log('Spell audio follows trajectory, listener rotation, first impact and effects mix.');

for(const side of [-.4,0,.4]){
  const g=new Expedition(book,null,()=>.99);
  g.mobs=[];g.spawn(0,['orc'],false);
  const m=g.mobs[0];
  Object.assign(m,{x:g.p.x,y:g.p.y-1.8,hp:100,max:100});
  g.alert(0);
  g.strike();
  assert(g.pendingStrike);
  m.x+=1.8*Math.tan(side);
  g.meleeStep(g.pendingStrike.remaining);
  assert(g.fx.hit);
  const {swing,hit,maulPan}=g.fx;
  const pans=listen([],{maul:{swing,hit,maulPan}});
  assert.equal(pans.length,1);
  assert(Math.abs(pans[0]-Math.sin(side))<1e-8,'Maul must sound at contact, got '+pans[0]);
}
assert.deepEqual(listen([],{maul:{swing:true,hit:false}}),[.31],'Air swing stays on the weapon side');

for(const yaw of [-Math.PI/2,Math.PI/2]){
  const g=new Expedition(book,null,()=>.99);
  g.mobs=[];g.s.scout=0;g.spawn(0,['orc'],false);g.alert(0);
  const [m]=g.mobs,{x,y}=g.p;
  Object.assign(m,{x,sx:x,y:y-1.5,sy:y-1.5,yaw:Math.PI,cd:0});
  g.tick(.02);
  assert(m.wind>0);
  g.p.yaw=yaw;
  g.rng=()=>0;
  while(m.wind)g.tick(.02);
  assert.equal(m.outcome,'miss');
  const {miss,missPan}=g.fx;
  assert.deepEqual(listen([],{maul:{miss,missPan}}),[-Math.sin(yaw)]);
}

for(const [cue,field,layers] of [
  ['breathCast','dragonBreath',1],['breathImpact','dragonImpact',2],
  ['flareCast','emberFlare',1],['flareImpact','flareImpact',1],
  ['galleryImpact','galleryImpact',2]
]){
  for(const yaw of [-Math.PI/2,Math.PI/2]){
    const area=[cue,field,{x:0,y:-3}];
    assert.deepEqual(listen([],{yaw,area}),Array(layers).fill(-Math.sin(yaw)),cue);
    assert.deepEqual(listen([],{yaw,area,sound:false}),[]);
    assert.deepEqual(listen([],{yaw,area:[cue,field,{x:0,y:0}]}),Array(layers).fill(0));
  }
}
