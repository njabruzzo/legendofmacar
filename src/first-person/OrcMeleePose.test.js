'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

require('./Figures');
require('./OrcMeleePose');
const baseline=globalThis.MacarFigures;
const overlay=globalThis.OrcMeleePose;

function loadIntegrated(){
  const figures=fs.readFileSync(path.join(__dirname,'Figures.js'),'utf8')
    .replace('    return config;\n  }\n  function matrix(','    if(root.OrcMeleePose)root.OrcMeleePose.apply(config,m,time,quiet);\n    return config;\n  }\n  function matrix(');
  const context={globalThis:{},console,require,module:{exports:{}},__dirname};
  context.globalThis=context;
  vm.createContext(context);
  vm.runInContext(figures,context);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'OrcMeleePose.js'),'utf8'),context);
  return context.MacarFigures;
}

const integrated=loadIntegrated();

function actor(extra={}){
  return {art:'orc',x:0,y:0,size:1.95,attack:'Slam',duration:.91,phase:0,...extra};
}

// Shared figures stay on the production pose. Only the ordinary orc slam moves.
for(const art of ['goblin','duergar','macar','orc']){
  const idle=actor({art,attack:undefined,wind:0,recovery:0});
  assert.deepEqual(overlay.pose(idle,0,false).joints,baseline.pose(idle,0,false).joints,art+' idle');
  const walk=actor({art,attack:undefined,walking:true,travelled:.31,mode:'chase'});
  assert.deepEqual(overlay.pose(walk,.4,false).joints,baseline.pose(walk,.4,false).joints,art+' walk');
}
const goblinSlam=actor({art:'goblin',duration:.58,wind:.24});
assert.deepEqual(overlay.pose(goblinSlam,0,false).joints,baseline.pose(goblinSlam,0,false).joints,'goblin slam');
const quiet=actor({wind:.24,recovery:0});
assert.deepEqual(overlay.pose(quiet,0,true).joints,baseline.pose(quiet,0,true).joints,'reduced motion');

const hold=actor({wind:.37,recovery:0});
const beforeHold=baseline.pose(hold,0,false);
const afterHold=overlay.pose(hold,0,false);
assert(afterHold.joints[5][0]>beforeHold.joints[5][0]+.15,'Wind-up raises the cleaver arm');
assert(afterHold.joints[1][0]>beforeHold.joints[1][0]+.04,'Wind-up coils the chest back');
assert(afterHold.joints[2][0]>beforeHold.joints[2][0]+.1,'Wind-up cocks the wrist');

const contactPose=actor({wind:0,recovery:.46});
const beforeContact=baseline.pose(contactPose,0,false);
const afterContact=overlay.pose(contactPose,0,false);
assert(afterContact.joints[5][0]>beforeContact.joints[5][0],'Contact keeps a committed chop');
assert(afterContact.joints[1][0]<beforeContact.joints[1][0],'Contact leans through the blow');

const late=actor({wind:0,recovery:.10});
const beforeLate=baseline.pose(late,0,false);
const afterLate=overlay.pose(late,0,false);
assert(afterLate.joints[5][0]>beforeLate.joints[5][0]+.06,'Recovery holds the arm up longer');

assert.deepEqual(
  overlay.pose(actor({wind:0,recovery:0}),0,false).joints,
  baseline.pose(actor({wind:0,recovery:0}),0,false).joints,
  'Finished recovery returns to the rest pose'
);

// The overlay reads clocks. It must not write simulation fields.
for(const hz of [30,60,144]){
  const m=actor({wind:.91,recovery:0});
  const duration=m.duration,attack=m.attack;
  for(let i=0;i<=Math.round(.91*hz);i++){
    m.wind=Math.max(0,.91-i/hz);
    overlay.pose(m,i/hz,false);
    assert.equal(m.duration,duration);
    assert.equal(m.attack,attack);
  }
  m.wind=0;m.recovery=.46;
  for(let i=0;i<=Math.round(.46*hz);i++){
    m.recovery=Math.max(0,.46-i/hz);
    overlay.pose(m,.91+i/hz,false);
    assert.equal(m.recovery,Math.max(0,.46-i/hz));
  }
}

function plantAndContact(figures,label){
  const {sculpt,draw,contact}=figures;
  for(const low of [false,true]){
    const {indices,vertices,bones}=sculpt('orc',low);
    const soles=[9,10].map(bone=>{
      const ids=[];
      indices.forEach((j,i)=>{
        if(bones[j]===bone&&vertices[6*j+2]===0)ids.push(i);
      });
      assert(ids.length);
      return ids;
    });
    for(const yaw of [0,.83,Math.PI]){
      const m=actor();
      const frame=(wind,recovery,quiet=false)=>{
        Object.assign(m,{wind,recovery});
        const [front,rear]=draw(m,0,.91,quiet,yaw,low);
        return soles.map(ids=>ids.map(i=>{
          const k=i*8-front.data.length;
          return k<0?front.data.slice(i*8,i*8+3):rear.data.slice(k,k+3);
        }));
      };
      const idle=frame(0,0);
      for(const [wind,recovery] of [[.37,0],[.24,0],[.04,0],[0,.46],[0,.41],[0,.21],[0,0]]){
        const [lead,back]=frame(wind,recovery);
        assert.deepEqual(back,idle[1],label+' rear boot stays planted');
        if(wind===.24)assert(lead.every(v=>v[2]>.08),label+' lead boot clears the floor');
        if(wind===.04||recovery>=.41){
          assert(lead.every(v=>Math.abs(v[2])<1e-6),label+' lead sole lands flat before impact');
          const advance=(lead[0][0]-idle[0][0][0])*Math.sin(yaw)-(lead[0][1]-idle[0][0][1])*Math.cos(yaw);
          assert(advance>.18&&advance<.32,label+' lead foot steps toward the target');
        }
        if(recovery===.46){
          const {x,y,z}=contact(m);
          const lateral=x*Math.cos(yaw)+y*Math.sin(yaw);
          assert(Math.abs(lateral)<.08&&z<1.12,label+' contact stays centred below the face');
          const pitch=.062,depth=1.95-x*Math.sin(yaw)+y*Math.cos(yaw),height=z-1.46;
          const up=height*Math.cos(pitch)-depth*Math.sin(pitch);
          const forward=depth*Math.cos(pitch)+height*Math.sin(pitch);
          assert(forward>.5&&Math.abs(up/forward)*.93*16/9<.88,label+' contact stays in view');
        }
      }
      assert.deepEqual(frame(0,.46,true),idle,label+' reduced motion keeps boots at rest');
    }
  }
}

plantAndContact(integrated,'integrated');

// Contact stays on the existing recovery start, independent of frame rate.
for(const hz of [30,60,144]){
  const before=actor({wind:0,recovery:.46});
  const after=actor({wind:0,recovery:.46});
  baseline.draw(before,0,.91,false,0,false);
  integrated.draw(after,0,.91,false,0,false);
  const a=baseline.contact(before),b=integrated.contact(after);
  assert(a&&b,hz+' Hz contact exists at recovery start');
  assert(Math.abs(a.z-b.z)<.08,hz+' Hz contact height stays near the damage event');
}

const blocked=actor({outcome:'block'});
const {sculpt,draw}=integrated;
const {indices,bones}=sculpt('orc',false);
const blade=[];
indices.forEach((j,i)=>{if(bones[j]===2)blade.push(i*8+1);});
for(let frame=0;frame<46;frame++){
  blocked.recovery=.46-frame*.01;
  const [front,rear]=draw(blocked,0,.91+frame*.01,false,0,false);
  const reach=Math.max(...blade.map(i=>-(i<front.data.length?front.data[i]:rear.data[i-front.data.length])));
  assert(reach<1.45,'Guarded chop stays clear of the camera');
}

console.log('Ordinary orc slam overlay keeps clocks, plant and contact at 30/60/144 Hz');
