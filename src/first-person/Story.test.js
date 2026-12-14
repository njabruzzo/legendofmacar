'use strict';
const assert=require('node:assert/strict');
const {expedition,walk}=require('./Adventure.test');
const {Game,ring,opening}=require('./Adventure');
const {Expedition}=require('./Underworld');
const {signal}=require('./Score');
const book=require('../campaign/maps/campaign-levels.json');
for(const who of Object.keys(ring)){
  let g=expedition(84);
  assert.equal(g.s.log[0],opening);
  assert(!g.chooseRing(who));
  const before=g.s.party.map((_,i)=>g.ac(i));
  walk(g,1);g.act('use');assert.equal(g.fx.speech.brother,1);
  assert(!g.chooseRing('constructor'));
  // A deferred decision must survive closing the recruitment dialogue.
  g=new Game(book,JSON.parse(JSON.stringify(g.s)));
  assert(g.canChooseRing);
  g.s.combat={};assert(!g.chooseRing(who));g.s.combat=null;
  assert(g.chooseRing(who));
  assert.equal(g.message,ring[who].reply);
  assert(!g.chooseRing(who==='kin'?'macar':'kin'));
  assert.equal(g.campStory,ring[who].camp);
  const rations=g.s.bag.rations;
  g.act('camp');assert.equal(g.s.bag.rations,rations-1);
  assert(g.s.log.includes(ring[who].camp));
  for(const i of [2,4,3]){
    walk(g,i);g.act('use');assert.equal(g.fx.speech.brother,i);
  }
  const tales=new Set();
  while(g.campStory){
    assert(!tales.has(g.campStory));tales.add(g.campStory);g.act('camp');
  }
  assert.equal(tales.size,4);
  g=new Expedition(book,JSON.parse(JSON.stringify(g.s)));
  assert.equal(g.ring.end,ring[who].end);
  assert.equal(g.campStory,undefined);
  const mods=g.s.party.map((_,i)=>g.ac(i)-before[i]);
  assert.deepEqual(mods,who==='kin'?[0,2,2,2,2]:[1,0,0,0,0]);
  assert.equal(g.company.length,4);
}
const starts=[],stops=[],notes=[];
function node(){
  const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
  return {connect(dest){return dest;},pan:{},gain:param,frequency:{...param,setValueAtTime(f){notes.push(f);}},
    start(t){starts.push(t);},stop(t){stops.push(t);}};
}
const ctx={currentTime:1,createGain:node,createOscillator:node,createStereoPanner:node};
for(let i=0;i<=4;i++)signal(ctx,node(),i);
assert.equal(starts.length,21);
assert.equal(new Set(notes.filter((_,i)=>i>=9&&i%3===2)).size,4);
for(let i=1;i<=4;i++){
  signal(ctx,node(),i,0,1,true);
  assert.deepEqual(notes.slice(-4),[293.66,440,587.33,880]);
  assert(stops.at(-1)-starts.at(-1)>1.5);
}
assert(starts.every((t,i)=>t<stops[i]));
console.log('Both ring choices, saved armor, camp memories and the reunion cadence passed.');
