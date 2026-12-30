'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {source,compileRig}=require('./FighterFixture');
require('./SkinSpider');
require('./Creatures');

// Exercise the recovery block with the Queen's actual skinned hooks.
const start=source.indexOf('      if(m.recovery&&!m.casting&&!quiet){');
const end=source.indexOf('      if(hit&&!quiet){',start);
assert(start>=0&&end>start);
const recover=compileRig('m','modeled','contacts','quiet','card',`
  const p={x:0,y:0},Z=1.46,cs=1,sn=0,z=0,size=m.size;
  const dx=-m.x,dy=-m.y,d=Math.hypot(dx,dy),bodyHeight=size*.53;
  const follow=(m.recovery/.46)**2,quad=()=>{},proceduralContact=undefined;
  const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
  ${source.slice(start,end)}
`);
for(const distance of [1.8,2.2,2.45])for(const outcome of ['hit','block','parry'])
test('Queen Pounce '+outcome+' at '+distance+'m stays between the hooks',()=>{
  const m={key:'spiderQueen',art:'spiderQueen',x:0,y:-distance,size:3.4,attack:'Pounce',
    duration:.52,strikeDistance:distance,outcome,hits:1,recovery:.46};
  const cache=new WeakMap();
  function frame(quiet=false,painted=false){
    const batch=!painted&&MacarCreatures.draw(m,.015,0,quiet,Math.PI,distance,Math.PI);
    const cards=[];
    recover(m,batch,cache,quiet,(key,at)=>cards.push(at));
    return {cards,fangs:batch.fangs};
  }
  const {cards,fangs:[a,b]}=frame();
  assert.equal(cards.length,1);
  const first={...cards[0]};
  // The existing camera inset preserves the projected hook midpoint.
  for(const [axis,eye] of [['x',0],['y',0],['z',1.46]]){
    const expected=(a[axis]+b[axis])*.5*.925+eye*.075;
    assert(Math.abs(first[axis]-expected)<1e-6,outcome+' at '+distance+'m on '+axis);
  }
  m.recovery=.39;
  assert.deepEqual(frame().cards[0],first,'Burst stays planted during recoil');
  assert.deepEqual(frame(false,true).cards[0],first,'Painted preserves the current burst');
  m.hits++;
  assert.notEqual(frame().cards[0].z,first.z,'Next hit samples a new contact');
  assert.equal(frame(true).cards.length,0,'Quiet motion suppresses sparks');
  m.hits++;
  assert.equal(frame(false,true).cards[0].z,m.size*.53,'Painted fallback ignores stale muzzle');
});
