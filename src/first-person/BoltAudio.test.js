'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
require('./Adventure.test');
const {Expedition,bearing,clamp}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const source=require('node:fs').readFileSync(require.resolve('./Play'),'utf8');
const helpers=['mix','noise','needsRetry','event'].map(name=>{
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
function listen(shots,{yaw=0,guard=false,parry=0,cover=false,sound=true,effects=85,quiet=false,slam=false}={}){
  const g=new Expedition(book,null,()=>.95);
  Object.assign(g.p,{x:0,y:0,yaw});g.fx={};g.guarding=guard;g.timers.parry=parry;
  g.world={floorAt:()=>0,free:()=>true,clear:()=>!cover};g.shots=shots;
  if(slam)g.fx.impact={x:1,y:0,attack:'Slam'};
  g.projectiles(.2);
  const pans=[];
  function node(){
    return {gain:{setTargetAtTime(value){this.value=value;},setValueAtTime(){},
      linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},frequency:{},pan:{},
      connect(to){this.target=to;return to;},start(){},stop(){}};
  }
  const bus=node(),levels={music:72,ambience:65,effects};
  const ctx={g,clamp,bearing,opts:{sound,quiet,levels},grain:{},master:node(),channels:levels,
    buses:{effects:bus,music:node(),ambience:node()},
    sound:{currentTime:0,createBufferSource:node,createGain:node,createBiquadFilter:node,
      createStereoPanner(){const p=node();pans.push(p);return p;}},
    saveId:'test',notify(){},store(){},play(){}};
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
