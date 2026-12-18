'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
require('./Figures');
const {catalog,draw,sculpt}=globalThis.MacarFigures;
const {Expedition,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
assert.equal(Object.keys(catalog).length,8);
for(const art of Object.keys(catalog)){
  const full=sculpt(art,false),far=sculpt(art,true);
  assert(far.indices.length<full.indices.length);
  for(const mesh of [full,far]){
    assert.equal(mesh.vertices.length,mesh.bones.length*6);
    assert.equal(mesh.indices.length%3,0);
    assert(mesh.indices.every(i=>i<mesh.bones.length));
    assert(mesh.bones.every(i=>i<mesh.pivots.length));
    for(let i=3;i<mesh.vertices.length;i+=6)
      assert(mesh.vertices[i]>=0&&mesh.vertices[i]<=1&&mesh.vertices[i+1]>=0&&mesh.vertices[i+1]<=1,art+' UV');
  }
  const actor={art,x:1,y:2,size:1.8,phase:0};
  const pose=(t,quiet=false,yaw=Math.PI)=>draw(actor,.5,t,quiet,yaw);
  const [front,rear]=pose(0);
  assert.equal(front.key,art);assert.equal(rear.key,'mantles');
  const start=front.data.slice();
  for(const yaw of [0,.8,2.7,-.85]){
    const batches=pose(.8,false,yaw);
    for(const batch of batches){
      assert(batch.data.every(Number.isFinite));
      for(let i=2;i<batch.data.length;i+=8)assert(batch.data[i]>=.4999,art+' under floor');
    }
  }
  Object.assign(actor,{walking:true,travelled:.31,mode:'chase'});
  assert.notDeepEqual(pose(1)[0].data,start);
  assert.deepEqual(pose(1,true)[0].data,start);
  actor.walking=false;actor.wind=.000001;
  const last=pose(2)[0].data.slice();
  actor.wind=0;actor.recovery=.46;
  assert(pose(2)[0].data.every((v,i)=>Math.abs(v-last[i])<.0001),art+' strike discontinuity');
  actor.recovery=0;actor.flash=.16;
  assert.notDeepEqual(pose(3)[0].data,start);
  actor.fallenAt=4;
  const collapsed=pose(5)[0].data.slice();
  assert.notDeepEqual(collapsed,start);
  assert.deepEqual(pose(12)[0].data,collapsed);
  assert(front.settled&&rear.settled);
}
const g=new Expedition(book);
const walk=(n,input={})=>{
  for(let j=0;j<n;j++){
    g.tick(1/60,input);
    if(g.scout)assert(g.world.free(g.scout.x,g.scout.y,.28));
  }
};
g.command('scout');assert(!g.s.scout);
walk(15,{forward:1});assert.equal(g.nearby().act,'pordoom');
g.command('use');walk(191,{forward:1});walk(60);
assert.equal(g.s.scout,1);assert.equal(g.scout.art,'pordoom');
assert(dist(g.scout,g.guide.towards)<dist(g.p,g.guide.towards));
assert(dist(g.scout,g.p)<4.1);
const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)));
restored.tick(.016);assert.equal(restored.scout.art,'pordoom');
g.command('pin',0);walk(105);
assert(g.scout.y>g.p.y,'Pinned room is behind Macar');
g.command('pin',4);walk(13);
assert(g.scout.pivoting,'Reversing the route starts a planted turn');
const travelled=g.scout.travelled;
g.command('scout',1);walk(1);
assert.equal(g.scout.travelled,travelled,'Reselecting the guide mid-turn keeps his feet planted');
walk(96);assert(g.scout.y<g.p.y);
walk(1,{sneak:true});assert.equal(g.scout,null);
walk(1);assert(g.scout);
g.command('scout');walk(3);assert.equal(g.s.scout,0);assert.equal(g.scout,null);
g.command('scout',2);assert.equal(g.s.scout,0,'Cannot summon an unrecruited guide');
g.command('scout');walk(280,{forward:1});
assert.equal(g.s.ix,4);assert(g.scout.y>g.p.y,'Guide points back to the entrance for the remaining kin');
const hp=g.s.party[1].hp;g.s.party[1].hp=0;walk(1);assert.equal(g.scout,null);
g.s.party[1].hp=hp;walk(1);assert(g.scout);
g.s.combat={round:0};g.scoutStep(.01);assert.equal(g.scout,null);
console.log('8 articulated figures, near/far mesh bounds, motion, attack timing, falls, recruitment, guide selection, pins, cover and save restoration passed');


// Even a diagonal or lateral walk transfers weight to only one foot.
// The raised leg bends its knee, the planted leg does not.
for(const art of Object.keys(catalog)){
  for(const [moveForward,moveSide] of [[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[.707,-.707],[-.707,.707],[-.707,-.707]]){
    for(const travelled of [.12,.63]){
      const actor={art,walking:true,mode:'chase',moveForward,moveSide,travelled};
      const joints=globalThis.MacarFigures.pose(actor,0,false).joints;
      const left=joints[7][5],right=joints[8][5];
      assert(left>0||right>0,art+' moving foot');
      assert(left===0||right===0,art+' both feet airborne');
      assert.equal(joints[9][0]<0,left>0,art+' left knee');
      assert.equal(joints[10][0]<0,right>0,art+' right knee');
      const quiet=globalThis.MacarFigures.pose(actor,0,true).joints;
      assert.equal(quiet[7][5]+quiet[8][5],0,art+' reduced motion');
    }
  }
}


// Preserve fixed quiet figures without reskinning, but never reuse a
// living mesh after an awakening, attack, tint or transform change.
for(const art of [...Object.keys(catalog),...Object.keys(globalThis.MacarFigures.prototypeCatalog)]){
  for(const low of [false,true]){
    const m={art,size:1.2,x:1,y:2,spirit:false};
    const sample=(time,quiet=true,yaw=.4)=>draw(m,.2,time,quiet,yaw,low);
    const first=sample(0),revision=first[0].revision;
    const data=first.map(part=>part.data.slice());
    assert.equal(sample(1)[0].revision,revision,art+' static quiet figure');
    assert.equal(first[1].revision,revision);
    first.forEach((part,i)=>assert.deepEqual(part.data,data[i]));
    let step=1;
    for(const modify of [()=>{m.x+=.4},()=>{m.size*=.9},()=>{m.spirit=true},
        ()=>{m.flash=.16},()=>{m.wind=.2},()=>{m.wind=0;m.recovery=.4},
        ()=>{m.recovery=0},()=>{m.fallenAt=++step},()=>{m.risingAt=++step},
        ()=>{delete m.fallenAt;delete m.risingAt}]){
      const prior=first[0].revision;
      modify();
      const time=++step;
      const next=sample(time);
      assert.notEqual(next[0].revision,prior,art+' invalidate fixed pose');
      const fresh=draw({...m},.2,time,true,.4,low);
      next.forEach((part,i)=>assert.deepEqual(part.data,fresh[i].data));
    }
    const prior=first[0].revision;
    sample(++step,false);
    assert.notEqual(first[0].revision,prior);
    const animated=first[0].revision;
    sample(++step,true);
    assert.notEqual(first[0].revision,animated);
    const fixed=first[0].revision;
    sample(++step,true,-.9);
    assert.notEqual(first[0].revision,fixed);
    const turned=first[0].revision;
    sample(++step,true,-.9);
    assert.equal(first[0].revision,turned);
  }
}


// Contact anchors must describe this pose, including after cached idle,
// collapse, awakening and a cast with no articulated palm.
for(const art of [...Object.keys(catalog),...Object.keys(globalThis.MacarFigures.prototypeCatalog)]){
  for(const low of [false,true]){
    const m={art,size:1.2,x:1,y:2,recovery:.46,casting:false};
    const sample=(time,quiet=false)=>draw(m,.2,time,quiet,.4,low);
    const contact=()=>globalThis.MacarFigures.contact(m);
    const label=art+' low='+low;
    sample(1);
    const first=contact();
    assert(first&&Object.values(first).every(Number.isFinite),label+' melee contact');
    m.recovery=0;sample(2,true);
    assert.equal(contact(),undefined,label+' idle contact');
    sample(3,true);
    assert.equal(contact(),undefined,label+' cached idle contact');
    m.x+=2;m.recovery=.46;sample(4);
    assert(contact()&&Math.abs(contact().x-first.x-2)<.07,label+' translated contact');
    m.fallenAt=5;sample(6);
    assert.equal(contact(),undefined,label+' fallen contact');
    sample(7);
    assert.equal(contact(),undefined,label+' cached fallen contact');
    m.risingAt=8;sample(8.5);
    assert.equal(contact(),undefined,label+' rising contact');
    delete m.fallenAt;delete m.risingAt;
    m.recovery=0;m.casting=true;m.wind=.3;sample(10);
    if(art==='elf')assert(contact()&&Object.values(contact()).every(Number.isFinite),label+' cast palm');
    else assert.equal(contact(),undefined,label+' cast without palm');
    m.wind=0;sample(11,true);
    assert.equal(contact(),undefined,label+' ended cast');
  }
}

// Reusing joint matrices must not leak transforms between actors or poses.
for(const art of [...Object.keys(catalog),...Object.keys(globalThis.MacarFigures.prototypeCatalog)]){
  for(const low of [false,true]){
    const actor={art,x:1,y:2,size:1.8,phase:.3};
    const other={art,x:-3,y:4,size:1.1,phase:.8};
    for(const change of [{walking:true,travelled:.3,moveSide:.4},
        {walking:false,wind:.2,attack:'Slam'}, {wind:0,recovery:.4,outcome:'parry'},
        {recovery:0,flash:.16},{fallenAt:6},{risingAt:7},
        {fallenAt:null,risingAt:null,flash:0,casting:true,wind:.2,attack:'Cast'}]){
      Object.assign(actor,change);
      draw(other,.1,7.4,false,-1.3,low);
      const actual=draw(actor,.5,7.5,false,.8,low);
      const fresh=draw({...actor},.5,7.5,false,.8,low);
      actual.forEach((batch,i)=>assert.deepEqual(batch.data,fresh[i].data,art+' reused matrices'));
    }
  }
}
