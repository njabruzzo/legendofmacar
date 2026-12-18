'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
require('./SkinRat');
require('./SkinSpider');
require('./SkinWolf');
require('./Creatures');
const {Expedition,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const {animation,draw,clips}=globalThis.MacarCreatures;
const fresh=state=>new Expedition(book,state,()=>.57);

for(const key of Object.keys(clips)){
  const m={key,size:1.1,x:1,y:2};
  // A restored pounce may be drawn before the first simulation tick.
  for(const strikeDistance of [{toString:null},'invalid',-1,Infinity]){
    const attack={...m,wind:.1,duration:.52,attack:'Pounce',mode:'chase'};
    const expected=draw({...attack},0,.2,false,.38).data.slice();
    const actual=draw({...attack,strikeDistance},0,.2,false,.38).data;
    assert(actual.every(Number.isFinite),key);
    assert(actual.every((v,i)=>v===expected[i]),key+' uses the default reach');
  }
  const pose=(time,quiet=false)=>draw(m,0,time,quiet,.38);
  const batch=pose(0),start=batch.data.slice();
  assert.equal(start.length%24,0);
  assert(start.length>10000&&start.every(Number.isFinite),key);
  assert.equal(animation(m,0,false)[0],'Idle');
  m.walking=true;
  m.travelled=1.87;
  assert.equal(animation(m,0,false)[0],'Walk');
  assert.notDeepEqual(pose(.25).data,start);
  m.mode='chase';
  m.wind=.58;
  assert.equal(animation(m,1,false)[0],'Attack');
  assert.equal(animation(m,1,true)[0],'Idle');
  m.wind=.000001;
  const before=pose(1).data.slice();
  m.wind=0;m.recovery=.46;
  const contact=pose(1.001).data;
  assert(Math.abs(animation(m,1.001,false)[1]-clips[key].contact)<1e-5);
  assert(contact.every((f,i)=>Math.abs(f-before[i])<.001),key+' discontinuity');
  assert.equal(contact,batch.data); // No new mesh allocation between frames.
  m.fallenAt=2;
  const first=pose(2).data.slice(),end=pose(5).data.slice();
  assert.notDeepEqual(first,end);
  assert.deepEqual(pose(8).data,end);
  assert(batch.settled&&end.every(Number.isFinite));
  // The same corpse object can be repositioned or rendered on a different
  // floor. A cached settled mesh must match a fresh render at that transform.
  m.x+=.75;m.y-=.5;
  const shifted=draw(m,.4,8,false,1.2).data.slice();
  assert.deepEqual(shifted,draw({...m},.4,8,false,1.2).data,key+' stale corpse transform');
  assert.notDeepEqual(shifted,end);
  m.size*=.8;
  assert.deepEqual(draw(m,.4,8,false,1.2).data,draw({...m},.4,8,false,1.2).data,key+' stale corpse scale');
  m.fallenAt=8;
  const falling=draw(m,.4,8,false,1.2);
  assert.equal(falling.settled,false,key+' new fall must not reuse settled mesh');
  assert.deepEqual(falling.data,draw({...m},.4,8,false,1.2).data);
  assert.equal(draw(m,.4,12,false,1.2).settled,true);
}

const g=fresh();
g.mobs=[];
g.spawn(0,['rat'],false);
const rat=g.mobs[0];
rat.y=g.p.y-1.41;
g.command('lock');
assert.equal(g.locked,rat);
for(let i=0;i<12;i++)g.tick(.02,{side:.42});
assert(g.p.pitch<-.4&&g.p.yaw<0);
assert.equal(g.aim(3),rat);
g.tick(.02,{turn:1});assert.equal(g.locked,null);
g.command('lock');assert.equal(g.locked,rat);
const clear=g.world.clear;
g.world.clear=()=>false;
g.track(.01);assert.equal(g.locked,null);
g.command('lock');assert.equal(g.locked,null);
g.world.clear=clear;
g.command('lock');assert.equal(g.locked,rat);
rat.hp=0;
g.cleanup();
assert.equal(g.locked,null);
assert.equal(g.corpses.length,1);
assert.equal(g.floor.remains.length,1);
const saved=JSON.parse(JSON.stringify(g.s));
const restored=fresh(saved);
assert.equal(restored.corpses.length,1);
const body=restored.corpses[0];
assert.equal(dist(rat,body),0);
assert.equal(body.yaw,rat.yaw);
assert.equal(animation(body,restored.time,false)[1],1);
assert(!restored.mobs.some(m=>m.key==='rat'&&m.ix===0));
const records=saved.floors[1].remains;
for(const patch of [{art:undefined},{art:7},{size:null},{x:null},{yaw:'bad'}]){
  records.push({...records[0],...patch});
}
records.push(null);
const recovered=fresh(saved);
assert.equal(recovered.corpses.length,1,'Only drawable bodies reach the renderer');
assert.equal(recovered.floor.remains.length,7,'Keep unrecognized records in the save');
assert(!recovered.mobs.some(m=>m.key==='rat'&&m.ix===0));
delete saved.floors[1].remains;
assert.equal(fresh(saved).corpses.length,0);
console.log('Creature animation, strike timing, reduced motion, tracking, occlusion, remains and old saves passed');



 // Reduced-motion idle meshes do not need to be skinned again every frame.
 // Verify cache invalidation for movement, tint, animation and queen framing.
for(const key of Object.keys(clips)){
  const m={key,size:1.1,x:1,y:2};
  const first=draw(m,0,1,true,.38,2,.4),revision=first.revision;
  const idle=first.data.slice();
  assert.equal(draw(m,0,2,true,.38,2,.4).revision,revision,key+' quiet mesh reused');
  assert.deepEqual(first.data,idle);
  m.x+=.4;
  assert.notEqual(draw(m,0,3,true,.38,2,.4).revision,revision);
  assert.deepEqual(first.data,draw({...m},0,3,true,.38,2,.4).data);
  const moved=first.revision;
  m.flash=.16;
  assert.notEqual(draw(m,0,4,true,.38,2,.4).revision,moved);
  assert.deepEqual(first.data,draw({...m},0,4,true,.38,2,.4).data);
  const tinted=first.revision;
  draw(m,0,4,false,.38,2,.4);
  assert.notEqual(first.revision,tinted);
  const animated=first.revision;
  draw(m,0,5,true,.38,2,.4);
  assert.notEqual(first.revision,animated,key+' return from normal motion');
  assert.deepEqual(first.data,draw({...m},0,5,true,.38,2,.4).data);
  if(key==='spiderQueen'){
    const prior=first.revision;
    draw(m,0,5,true,.38,2,.9);
    assert.notEqual(first.revision,prior,'queen follows camera-relative brace');
    assert.deepEqual(first.data,draw({...m},0,5,true,.38,2,.9).data);
    const turned=first.revision;
    draw(m,0,5,true,.38,3,.9);
    assert.notEqual(first.revision,turned,'queen updates brace distance');
    assert.deepEqual(first.data,draw({...m},0,5,true,.38,3,.9).data);
  }
}

// A signed remainder on restored animation offsets must not select a frame
// before the start of its own clip. Valid positive cycles remain unchanged.
for(const key of Object.keys(clips)){
  for(const walking of [false,true]){
    for(const phase of [-1e-18,-.125,-1.375,-Number.MAX_VALUE,0,.125,1.375,Number.MAX_VALUE]){
      const actor={key,size:1.1,x:1,y:2,phase,walking,travelled:0,mode:'chase'};
      const [clip,u]=animation(actor,0,false);
      assert(walking?['Run','Walk'].includes(clip):clip==='Idle',key+' clip');
      assert(Number.isFinite(u)&&u>=0&&u<1,key+' bounded cycle '+phase);
      if(walking&&Math.abs(phase)<2){
        const expected=phase===-1e-18?0:phase-Math.floor(phase);
        assert.equal(u,expected,key+' wrapped phase');
      }
      assert(draw(actor,0,0,false,.38).data.every(Number.isFinite),key+' finite restored mesh');
    }
  }
}
