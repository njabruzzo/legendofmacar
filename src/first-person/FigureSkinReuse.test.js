'use strict';
const assert=require('node:assert/strict');
require('./Figures');
const {catalog,prototypeCatalog,sculpt,draw,contact}=globalThis.MacarFigures;
let original=0,unique=0,corners=0,poses=0;
for(const art of [...Object.keys(catalog),...Object.keys(prototypeCatalog)])for(const low of [false,true]){
  const {vertices,bones,indices,skin}=sculpt(art,low);
  assert(skin.vertices.length<bones.length,art+' duplicate positions');
  assert.equal(skin.triangleOffsets.length,indices.length);
  assert(skin.triangleOffsets instanceof Uint16Array,art+' compact offsets');
  assert.equal(skin.triangleOffsets.byteLength,2*indices.length);
  original+=bones.length;unique+=skin.vertices.length;corners+=indices.length;
  for(let i=0;i<indices.length;i++){
    const vertex=indices[i],offset=skin.triangleOffsets[i];
    assert.equal(offset%3,0);
    const representative=skin.vertices[offset/3];
    assert.equal(bones[representative],bones[vertex]);
    assert.deepEqual(vertices.slice(6*representative,6*representative+3),
      vertices.slice(6*vertex,6*vertex+3));
  }
  const actor={art,size:1.2,x:1,y:2,phase:.8};
  for(const changes of [{},{walking:true,travelled:.35,moveForward:.5,moveSide:.5},
    {walking:false,wind:.12,attack:'Slam'},{wind:0,recovery:.42,outcome:'block'},
    {recovery:0,flash:.16},{spirit:true},{flash:0},{spirit:false},{fallenAt:1},{risingAt:3},
    {fallenAt:null,risingAt:null,flash:0,casting:true,wind:.2,attack:'Cast'}]){
    Object.assign(actor,changes);
    for(const yaw of [0,.4,-2.8])for(const quiet of [false,true]){
      const actual=draw(actor,.5,3.6,quiet,yaw,low);
      const fresh={...actor};
      const expected=draw(fresh,.5,3.6,quiet,yaw,low);
      for(let i=0;i<actual.length;i++){
        assert.deepEqual(actual[i].data,expected[i].data);
        assert(actual[i].data.every(Number.isFinite));
      }
      assert.deepEqual(contact(actor),contact(fresh));poses++;
    }
  }
}
console.log(original+' -> '+unique+' skin positions; '+corners+' triangle corners; '+poses+' pose checks');

// The returned batch pair is actor-owned, just like its existing mutable streams.
// Reuse it through dynamic, reduced-motion, settled and revival paths.
const actor={art:'macar',size:1,x:0,y:0};
const first=draw(actor,0,0,false,0);
// Callers must not be able to reorder the actor's cached batches.
assert.throws(()=>first.reverse(),TypeError);
assert.deepEqual(first.map(part=>part.key),['macar','mantles']);
for(const changes of [{walking:true,travelled:.2},{walking:false},{fallenAt:1},
  {risingAt:3},{fallenAt:null,risingAt:null}]){
  Object.assign(actor,changes);
  for(const quiet of [false,true,true])assert.strictEqual(draw(actor,0,4,quiet,0),first);
}
assert.notStrictEqual(draw({...actor},0,4,true,0),first);
assert.notStrictEqual(draw(actor,0,4,true,0,true),first);

// A model-to-painted fallback invalidates a previously rendered strike.
// Restoring the old art must not resurrect that stale contact.
const changing={art:'macar',size:1,x:0,y:0,recovery:.42,attack:'Slam'};
draw(changing,0,1,false,0);
assert(contact(changing),'modeled strike has a contact');
changing.art='unsupported-art';
assert.equal(contact(changing),undefined);
assert.equal(draw(changing,0,1,false,0),null);
changing.art='macar';
assert.equal(contact(changing),undefined);
draw(changing,0,1,false,0);
assert(contact(changing),'modeled contact restored only after drawing');
changing.art='orc';
assert.equal(contact(changing),undefined);
draw(changing,0,1,false,0);
assert(contact(changing),'new model has its own contact');
changing.recovery=0;
draw(changing,0,2,true,0);
assert.equal(contact(changing),undefined);

// Simulation may end or change an attack before the renderer draws again.
// Querying during that gap must not expose or later revive old contact.
const transition={art:'elf',size:1,x:0,y:0,recovery:.42,attack:'Slam'};
const render=()=>draw(transition,0,1,false,0);
render();
assert(contact(transition));
transition.recovery=0;
assert.equal(contact(transition),undefined);
transition.recovery=.42;
assert.equal(contact(transition),undefined);
render();
assert(contact(transition));
transition.casting=true;
transition.wind=.2;
transition.attack='Cast';
assert.equal(contact(transition),undefined);
render();
assert(contact(transition));
transition.fallenAt=1;
assert.equal(contact(transition),undefined);
transition.fallenAt=null;
assert.equal(contact(transition),undefined);
render();
assert(contact(transition));
transition.art='orc';
assert.equal(contact(transition),undefined);
transition.art='elf';
assert.equal(contact(transition),undefined);
render();
assert(contact(transition));
transition.risingAt=1;
assert.equal(contact(transition),undefined);

// Two consecutive attacks can share a phase if the renderer misses intervening
// frames. A different attack serial or attack type cannot reuse an old contact.
const serial={art:'orc',size:1,x:0,y:0,recovery:.42,attack:'Slam',hits:1};
draw(serial,0,1,false,0);
assert(contact(serial));
serial.hits=2;
assert.equal(contact(serial),undefined);
draw(serial,0,2,false,0);
assert(contact(serial));
serial.attack='Sweep';
assert.equal(contact(serial),undefined);
serial.attack='Slam';
assert.equal(contact(serial),undefined);
draw(serial,0,2,false,0);
assert(contact(serial));
