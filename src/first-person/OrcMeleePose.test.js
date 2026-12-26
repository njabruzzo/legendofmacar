'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

require('./Figures');
const baseline=globalThis.MacarFigures;

function loadFigures(hook){
  let figures=fs.readFileSync(path.join(__dirname,'Figures.js'),'utf8');
  if(hook){
    figures=figures.replace(
      '    return config;\n  }\n  function matrix(',
      '    if(root.OrcMeleePose)root.OrcMeleePose.apply(config,m,time,quiet);\n    return config;\n  }\n  function matrix('
    );
  }
  const context={console,require,module:{exports:{}},__dirname};
  context.globalThis=context;
  vm.createContext(context);
  vm.runInContext(figures,context);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'OrcMeleePose.js'),'utf8'),context);
  return context;
}

const unhooked=loadFigures(false);
const integrated=loadFigures(true);

function actor(extra={}){
  return {key:'orc',art:'orc',x:0,y:0,size:1.95,attack:'Slam',duration:.91,phase:0,...extra};
}

function armLift(figures,overlayPose,state){
  const before=baseline.pose(actor(state),0,false).joints[5][0];
  const after=(overlayPose||figures.pose)(actor(state),0,false).joints[5][0];
  return after-before;
}
function exact(actual,expected,label){
  assert(Math.abs(actual-expected)<1e-12,label+': '+actual+' != '+expected);
}
function samePose(actual,expected,label){
  assert.equal(JSON.stringify(actual),JSON.stringify(expected),label);
}

// Unhooked baseline versus one integrated call. The wrapper must not apply twice.
const hold={wind:.37,recovery:0};
exact(armLift(unhooked.MacarFigures,unhooked.OrcMeleePose.pose,hold),0.22,'unhooked wrapper lift');
exact(integrated.MacarFigures.pose(actor(hold),0,false).joints[5][0]-baseline.pose(actor(hold),0,false).joints[5][0],0.22,'integrated lift');
exact(armLift(integrated.MacarFigures,integrated.OrcMeleePose.pose,hold),0.22,'hooked wrapper lift');
assert.equal(integrated.OrcMeleePose.apply(integrated.MacarFigures.pose(actor(hold),0,false),actor(hold),0,false).joints[5][0],
  integrated.MacarFigures.pose(actor(hold),0,false).joints[5][0]);

for(const art of ['goblin','duergar','macar']){
  const idle=actor({key:art,art,attack:undefined,wind:0,recovery:0});
  samePose(unhooked.OrcMeleePose.pose(idle,0,false).joints,unhooked.MacarFigures.pose(idle,0,false).joints,art+' idle');
}
const goblinSlam=actor({key:'goblin',art:'goblin',duration:.58,wind:.24});
samePose(unhooked.OrcMeleePose.pose(goblinSlam,0,false).joints,unhooked.MacarFigures.pose(goblinSlam,0,false).joints,'goblin slam');
const quiet=actor({wind:.24,recovery:0});
samePose(unhooked.OrcMeleePose.pose(quiet,0,true).joints,unhooked.MacarFigures.pose(quiet,0,true).joints,'reduced motion');

// Leaders and guards share nearby art or rooms. They keep the production pose.
for(const other of [
  {key:'orcLeader',art:'orc'},
  {key:'orcGuard',art:'guard'},
  {key:'orcChief',art:'warlord'}
]){
  const foe=actor({...other,wind:.37,recovery:0});
  assert.equal(unhooked.OrcMeleePose.ordinarySlam(foe),false,other.key+' is not an ordinary orc');
  samePose(unhooked.OrcMeleePose.pose(foe,0,false).joints,unhooked.MacarFigures.pose(foe,0,false).joints,other.key+' slam');
  samePose(integrated.MacarFigures.pose(foe,0,false).joints,unhooked.MacarFigures.pose(foe,0,false).joints,other.key+' integrated');
}

const beforeHold=baseline.pose(actor(hold),0,false);
const afterHold=integrated.MacarFigures.pose(actor(hold),0,false);
exact(afterHold.joints[5][0],beforeHold.joints[5][0]+.22,'hold arm');
exact(afterHold.joints[1][0],beforeHold.joints[1][0]+.07,'hold chest');
exact(afterHold.joints[2][0],beforeHold.joints[2][0]+.16,'hold wrist');

const contactPose=actor({wind:0,recovery:.46});
const beforeContact=baseline.pose(contactPose,0,false);
const afterContact=integrated.MacarFigures.pose(contactPose,0,false);
assert(afterContact.joints[5][0]>beforeContact.joints[5][0],'Contact keeps a committed chop');
assert(afterContact.joints[1][0]<beforeContact.joints[1][0],'Contact leans through the blow');

const late=actor({wind:0,recovery:.10});
assert(integrated.MacarFigures.pose(late,0,false).joints[5][0]>baseline.pose(late,0,false).joints[5][0]+.06,
  'Recovery holds the arm up longer');

samePose(
  integrated.MacarFigures.pose(actor({wind:0,recovery:0}),0,false).joints,
  unhooked.MacarFigures.pose(actor({wind:0,recovery:0}),0,false).joints,
  'Finished recovery returns to the rest pose'
);

for(const hz of [30,60,144]){
  const m=actor({wind:.91,recovery:0});
  const duration=m.duration,attack=m.attack;
  for(let i=0;i<=Math.round(.91*hz);i++){
    m.wind=Math.max(0,.91-i/hz);
    integrated.MacarFigures.pose(m,i/hz,false);
    assert.equal(m.duration,duration);
    assert.equal(m.attack,attack);
  }
  m.wind=0;m.recovery=.46;
  for(let i=0;i<=Math.round(.46*hz);i++){
    m.recovery=Math.max(0,.46-i/hz);
    integrated.MacarFigures.pose(m,.91+i/hz,false);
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

plantAndContact(integrated.MacarFigures,'integrated');

function project(contact,distance,yaw=0){
  const pitch=.062,depth=distance-contact.x*Math.sin(yaw)+contact.y*Math.cos(yaw),height=contact.z-1.46;
  const up=height*Math.cos(pitch)-depth*Math.sin(pitch);
  const forward=depth*Math.cos(pitch)+height*Math.sin(pitch);
  return {forward,ndc:up/forward,inView:forward>.5&&Math.abs(up/forward)*.93*16/9<.88};
}

function bladeVisible(figures,actorState,distance){
  const {sculpt,draw}=figures;
  const {indices,bones}=sculpt('orc',false);
  const [front,rear]=draw(actorState,0,.91,false,0,false);
  let visible=0,total=0;
  indices.forEach((j,i)=>{
    if(bones[j]!==2)return;
    total++;
    const data=i*8<front.data.length?front.data:rear.data;
    const k=i*8<front.data.length?i*8:i*8-front.data.length;
    const x=data[k],y=data[k+1],z=data[k+2];
    const view=project({x,y,z},distance);
    if(view.forward>.2&&Math.abs(view.ndc)*0.93*16/9<1.05)visible++;
  });
  return {visible,total};
}

function stepAttack(m,dt){
  if(m.wind>0){
    if(m.wind>dt)m.wind-=dt;
    else{
      const tail=dt-m.wind;
      m.wind=0;
      m.recovery=Math.max(0,.46-tail);
    }
  }else if(m.recovery>0)m.recovery=Math.max(0,m.recovery-dt);
}

// Carry the first recovery residual after the wind-up frame that crosses impact.
for(const hz of [30,60,144]){
  for(const outcome of [undefined,'hit','block','parry','ward']){
    const before=actor({wind:.91,recovery:0,outcome});
    const after=actor({wind:.91,recovery:0,outcome});
    const dt=1/hz;
    let firstRecovery=null;
    for(let i=0;i<Math.round((.91+.46)*hz)+2;i++){
      stepAttack(before,dt);
      stepAttack(after,dt);
      assert.equal(after.wind,before.wind);
      assert.equal(after.recovery,before.recovery);
      baseline.draw(before,0,i*dt,false,0,false);
      integrated.MacarFigures.draw(after,0,i*dt,false,0,false);
      const a=baseline.contact(before),b=integrated.MacarFigures.contact(after);
      if(after.recovery>0){
        assert(a&&b,hz+' Hz '+outcome+' contact remains while recovery lasts');
        if(firstRecovery==null){
          firstRecovery=after.recovery;
          assert(firstRecovery<=.46&&firstRecovery>.46-dt-1e-12,hz+' Hz first recovery keeps the leftover frame');
          assert(project(b,1.95).inView,hz+' Hz 1.95 m contact stays in view');
          assert(Math.abs(a.z-b.z)<.08,hz+' Hz contact height stays near the damage event');
        }
      }else if(firstRecovery!=null){
        assert.equal(b,undefined,hz+' Hz contact clears when recovery ends');
      }
    }
    assert(firstRecovery!=null,hz+' Hz '+outcome+' reached recovery');
  }
}

// Close 1.64 m camera, ordinary orc still size 1.95. Contact centre can clip; the blade stays visible.
for(const hz of [60,144]){
  for(const outcome of [undefined,'block']){
    const m=actor({size:1.95,wind:.91,recovery:0,outcome});
    const dt=1/hz;
    let clipped=false,bladeFrames=0,frames=0;
    for(let i=0;i<Math.round((.91+.46)*hz)+2;i++){
      stepAttack(m,dt);
      integrated.MacarFigures.draw(m,0,i*dt,false,0,false);
      const hit=integrated.MacarFigures.contact(m);
      if(!hit)continue;
      frames++;
      if(!project(hit,1.64).inView)clipped=true;
      if(bladeVisible(integrated.MacarFigures,m,1.64).visible>0)bladeFrames++;
    }
    assert.equal(m.size,1.95);
    assert(frames>0,hz+' Hz '+outcome+' close view still has contact frames');
    assert(clipped,hz+' Hz '+outcome+' close contact centre can leave the view');
    assert.equal(bladeFrames,frames,hz+' Hz '+outcome+' close blade stays visible');
  }
}

const blocked=actor({outcome:'block'});
const {sculpt,draw}=integrated.MacarFigures;
const {indices,bones}=sculpt('orc',false);
const blade=[];
indices.forEach((j,i)=>{if(bones[j]===2)blade.push(i*8+1);});
for(let frame=0;frame<46;frame++){
  blocked.recovery=.46-frame*.01;
  const [front,rear]=draw(blocked,0,.91+frame*.01,false,0,false);
  const reach=Math.max(...blade.map(i=>-(i<front.data.length?front.data[i]:rear.data[i-front.data.length])));
  assert(reach<1.45,'Guarded chop stays clear of the camera');
}

function liftFrom(figuresSrc,poseSrc){
  const context={console,require,module:{exports:{}},__dirname};
  context.globalThis=context;
  vm.createContext(context);
  vm.runInContext(figuresSrc,context);
  if(poseSrc)vm.runInContext(poseSrc,context);
  const hold=actor({wind:.37,recovery:0});
  return context.MacarFigures.pose(hold,0,false).joints[5][0]-baseline.pose(hold,0,false).joints[5][0];
}

const root=path.join(__dirname,'../..');
const figuresSrc=fs.readFileSync(path.join(__dirname,'Figures.js'),'utf8');
const poseSrc=fs.readFileSync(path.join(__dirname,'OrcMeleePose.js'),'utf8');
const hookLine='    if(root.OrcMeleePose)root.OrcMeleePose.apply(config,m,time,quiet);\n';
const unhookedFigures=figuresSrc.replace(hookLine,'');
const hookedFigures=unhookedFigures.replace(
  '    return config;\n  }\n  function matrix(',
  hookLine+'    return config;\n  }\n  function matrix('
);
const patch=fs.readFileSync(path.join(__dirname,'orc-melee-01.integration.patch'),'utf8');
assert(patch.includes('OrcMeleePose.js'),'integration patch loads the pose script');
assert(patch.includes('root.OrcMeleePose.apply'),'integration patch hooks Figures.pose');
exact(liftFrom(hookedFigures,poseSrc),0.22,'both integration hunks lift once');
exact(liftFrom(hookedFigures,null),0,'Figures hook without the pose script yields no lift');
exact(liftFrom(unhookedFigures,poseSrc),0,'pose script without the Figures hook yields no lift');

const html=fs.readFileSync(path.join(root,'first-person.html'),'utf8');
const webHooked=figuresSrc.includes('root.OrcMeleePose');
const webScript=html.includes('src/first-person/OrcMeleePose.js');
if(webHooked||webScript){
  assert(webHooked&&webScript,'web integration needs both patch hunks');
  exact(liftFrom(figuresSrc,poseSrc),0.22,'web entry lifts once');
}else{
  exact(liftFrom(figuresSrc,poseSrc),0,'isolated web entry keeps the production pose');
}

const standalone=path.join(require('node:os').tmpdir(),'orc-melee-standalone-'+process.pid+'-'+Date.now()+'.html');
require('node:child_process').execFileSync(process.execPath,['tools/build-first-person.js',standalone],{cwd:root});
const built=fs.readFileSync(standalone,'utf8');
fs.unlinkSync(standalone);
const builtHook=built.includes('root.OrcMeleePose.apply');
const builtPose=built.includes('root.OrcMeleePose={apply,pose,weights,ordinarySlam}');
if(webHooked||webScript){
  assert(builtHook&&builtPose,'standalone integration needs both patch hunks');
}else{
  assert(!builtHook&&!builtPose,'isolated standalone keeps the production pose');
}

console.log('Ordinary orc slam overlay keeps one lift, leader poses, clocks, plant and close-view contact');
