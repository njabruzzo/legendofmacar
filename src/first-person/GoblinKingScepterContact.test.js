'use strict';
const {source,compileRig}=require('./FighterFixture');
const assert=require('node:assert/strict');
const code=source.slice(source.indexOf('    function fighter('),source.indexOf('    for(const m of g.corpses'));
const draw=compileRig('renderer','p','quad',code+';return fighter');
function measure(actor,soft,distance,wind,strike){
  const shaft=[],ruby=[];
  const fighter=draw({soft},{x:actor.x+Math.sin(actor.yaw)*distance,y:actor.y-Math.cos(actor.yaw)*distance},
    (key,a,b,c,d,color)=>{
      if(a!==d)return;
      if(key==='gold'&&color.join(',')==='1.18,0.85,0.39')shaft.push(a);
      if(key==='plain'&&['1.54,0.12,0.08','2,0.43,0.32','0.89,0.06,0.09'].includes(color.join(',')))ruby.push(a);
    });
  const contact=fighter(actor,.018,0,wind,strike);
  assert.equal(shaft.length,soft?12:16,'Both original shaft cap centers present');
  assert.equal(ruby.length,soft?12:16,'Both original ruby surface points present');
  return {contact,shaft,ruby};
}
const xyz=p=>[p.x,p.y,p.z];
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
let cells=0,missing=0;
for(const soft of [false,true])for(const yaw of [0,.9,Math.PI,-1.9])
for(const range of [1.8,2.5,4.9])for(const [wind,strike] of [[0,0],[.8,0],[.4,.6],[0,1],[0,.36]]){
  const actor={key:'goblinKing',art:'goblinKing',size:3.4,x:2,y:1,yaw,attack:'Sweep',hp:12};
  for(const attack of ['Sweep','Slam']){
    const {contact,shaft,ruby}=measure({...actor,attack},soft,range,wind,strike);
    cells++;
    if(!contact){missing++;continue;}
    // The visible cue belongs 60% along the rigid cap-to-cap shaft,
    // clear of the palm but not at the outer tip which often leaves frame.
    const expected=shaft[0].map((v,i)=>.4*v+.6*shaft[1][i]);
    assert(distance(xyz(contact),expected)<1e-10,'Contact tracks the visible striking shaft through the melee pose');
  }
  const casting=measure({...actor,attack:'Cast',casting:true,wind:.25},soft,range,wind,strike);
  assert(casting.contact&&distance(xyz(casting.contact),casting.ruby[0])<1e-10,
    'Original front ruby cast contact must remain unchanged');
}
console.log(cells+' melee geometry cells; '+missing+' missing melee anchors; '+cells/2+' preserved cast anchors');
assert.equal(missing,0,'Procedural king must return a genuine scepter impact location');

// Exercise the actual recovery rendering block including its cached contact.
// Omit unrelated world rendering and use a fresh map per sequence.
const living=source.slice(source.indexOf('    for(const m of g.mobs)if(visible(m)){'),
  source.indexOf('    for(const b of g.shots)'));
const procedural=source.slice(source.indexOf('    const rigged=m=>'),
  source.indexOf('    for(const m of g.corpses'));
const make=compileRig('p','renderer','contacts','g','quiet','quad','card',`
  const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),Z=1.46,t=quiet?0:g.time,style='Prototype';
  const source={floorAt:()=>0},root={};
  const visible=()=>true,animal=()=>false,miniature=()=>false,shadow=()=>{},swingArc=()=>{};
  const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
  ${procedural}
  ${living}
`);
let recoveryChecks=0;
for(const soft of [false,true])for(const yaw of [0,.8,Math.PI])for(const attack of ['Sweep','Slam'])
for(const outcome of ['hit','block','parry','miss','dodge','interrupted']){
  const p={x:0,y:0,yaw},Z=1.46;
  const m={key:'goblinKing',art:'goblinKing',size:3.4,hp:12,mode:'chase',phase:1,attack,outcome,
    x:Math.sin(yaw)*2.5,y:-Math.cos(yaw)*2.5,yaw:yaw+Math.PI,hits:1,recovery:.46};
  const cache=new WeakMap(),g={mobs:[m],time:1};
  function frame(quiet=false){
    const shaft=[],cards=[];
    make(p,{soft},cache,g,quiet,(k,a,b,c,d,cx)=>{
      if(k==='gold'&&a===d&&cx.join(',')==='1.18,0.85,0.39')shaft.push(a);
    },(k,pt,z,h,w,tone,push)=>cards.push({k,pt,z,h,w,tone,push}));
    const spark=cards.filter(c=>c.k==='attack'||c.k==='glare'||c.k==='aura');
    return {shaft:shaft[0].map((v,i)=>.4*v+.6*shaft[1][i]),spark};
  }
  const initial=frame();
  // The cache may be populated even for missed hits, but only hit/block/parry
  // produce a visible card. The frame's true cap is the anchor.
  const first=cache.get(m),orig=xyz(first);
  const eye=[p.x,p.y,Z],expected=initial.shaft.map((v,i)=>v*.84+eye[i]*.16);
  assert(distance(orig,expected)<1e-9,'Recovery cache lies on camera-to-scepter-shaft ray');
  const shown=['hit','block','parry'].includes(outcome);
  assert.equal(initial.spark.length,shown?(outcome==='parry'?2:1):0,'Outcome gating remains intact');
  // Recoil changes the shaft, not the frozen contact for the same hit.
  m.recovery=.39;
  frame();
  assert.deepEqual(xyz(cache.get(m)),orig,'Cache freezes contact through recovery');
  // A new hit refreshes the cached contact instead of retaining stale geometry.
  m.hits++;
  const next=frame();
  const nextExpected=next.shaft.map((v,i)=>v*.84+eye[i]*.16);
  assert(distance(xyz(cache.get(m)),nextExpected)<1e-9,'Next hit samples its own moving scepter');
  assert.equal(frame(true).spark.length,0,'Reduced motion suppresses contact cue');
  recoveryChecks++;
}
console.log(recoveryChecks+' real recovery-path cells (cached anchoring, new hit, outcome gating and reduced motion)');

// King Hall: 2.5 m from the true 3.4 m boss at committed contact. Project
// the geometry using the normal 16:9 gameplay perspective. This is a
// source-based geometry check, not a rendered pixel or device claim.
for(const soft of [false,true])for(const [attack,expected] of [['Sweep',[870,294]],['Slam',[476,344]]]){
  const p={x:0,y:0,yaw:0};
  const {contact}=measure({key:'goblinKing',art:'goblinKing',x:0,y:-2.5,yaw:Math.PI,size:3.4,attack},soft,2.5,0,1);
  const [x,y,z]=xyz(contact),w=1280,h=720,fy=Math.min(1.74,(w/h)*.93),fx=fy/(w/h);
  const pixel=[w*(.5+.5*fx*x/-y),h*(.5-.5*fy*(z-1.46)/-y)];
  assert(distance(pixel,expected)<2,'King Hall level-camera contact must follow visible shaft, not chest or outer tip');
}
