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
g.command('pin',4);walk(110);assert(g.scout.y<g.p.y);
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
