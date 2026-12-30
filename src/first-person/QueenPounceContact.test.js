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

test('Compact Queen bite raises both rigid hooks and keeps contact between them',()=>{
  const {draw}=MacarCreatures,d=2.2,cache=new WeakMap();
  const m={key:'spiderQueen',size:3.4,x:0,y:-d,attack:'Pounce',duration:.52,
    strikeDistance:d,outcome:'block',hits:1,recovery:.46};
  const base=draw({...m,key:'spider'},0,0,false,0).data.length;
  function pose(pitch,quiet=false){
    const batch=draw(m,.015,.1,quiet,Math.PI,d,Math.PI,pitch);
    return {data:batch.data.slice(),face:{...m.muzzle},sockets:batch.fangs.map(p=>({...p}))};
  }
  const old=pose(0),raised=pose(1.03);
  assert.deepEqual(raised.face,old.face);
  assert.equal(raised.sockets.length,2);
  for(const side of [0,1]){
    const i=base+side*(old.data.length-base)/2,j=i+13*8; // QueenBite root and hook tip
    const length=v=>Math.hypot(v[i]-v[j],v[i+1]-v[j+1],v[i+2]-v[j+2]);
    // The 480×270 action bar starts at y=184 with 150% text and a 34px bottom inset.
    // Each ivory hook has twenty triangles before the lenses and crest.
    for(let k=i;k<i+60*8;k+=8){
      const screenY=135+223.2*(raised.data[k+2]-1.46)/raised.data[k+1];
      assert(screenY<180,'ivory clears the action bar');
    }
    assert(raised.data[j+2]>old.data[j+2],'tip rises');
    assert(raised.sockets[side].z>old.sockets[side].z,'warning socket rises');
    assert(Math.abs(length(raised.data)-length(old.data))<.003,'no stretching');
  }
  function contact(){
    const batch=draw(m,.015,.1,false,Math.PI,d,Math.PI,1.03),cards=[];
    recover(m,batch,cache,false,(key,at)=>cards.push({...at}));
    assert.equal(cards.length,1);
    return cards[0];
  }
  const first=contact(),[a,b]=raised.sockets;
  for(const [axis,eye] of [['x',0],['y',0],['z',1.46]])
    assert(Math.abs(first[axis]-((a[axis]+b[axis])*.5*.925+eye*.075))<1e-6);
  m.recovery=.36;
  assert.deepEqual(contact(),first,'contact stays planted through recoil');
  assert.deepEqual(pose(1.03,true),pose(0,true));
  m.casting=true;
  assert.deepEqual(pose(1.03),pose(0));
  m.casting=false;m.fallenAt=0;
  assert.deepEqual(pose(1.03),pose(0));
});

test('A retreat leaves both hook warnings above compact controls through melee reach',()=>{
  const m={key:'spiderQueen',size:3.4,x:0,y:-2.52,attack:'Pounce',duration:.52,
    strikeDistance:2.52,outcome:'hit',hits:1,recovery:.46};
  for(const d of [2.52,2.9,3.019]){
    const {fangs,data}=MacarCreatures.draw(m,.015,.52,false,Math.PI,d,Math.PI,1.03);
    // Include the upward camera kick on a hit.
    const screenY=(y,z)=>135-223.2*Math.tan(Math.atan((z-1.46)/(d+m.y-y))-.34*.062);
    for(const fang of fangs)
      assert(screenY(fang.y,fang.z)<184,'socket above enlarged actions at '+d+' m');
    const base=MacarCreatures.draw({...m,key:'spider'},.015,.52,false,Math.PI,d).data.length;
    for(const side of [0,1]){
      const start=base+side*(data.length-base)/2;
      for(let i=start;i<start+60*8;i+=8)
        assert(screenY(data[i+1],data[i+2])<184,'ivory above enlarged actions at '+d+' m');
    }
  }
});

test('Tracking the retreating bite keeps the crest down without moving the feet',()=>{
  const m={key:'spiderQueen',size:3.4,x:0,y:-2.52,attack:'Pounce',duration:.52,
    strikeDistance:2.52,outcome:'block',hits:1,recovery:.46};
  function sample(hookPitch,lookPitch,time=.52){
    const actor={...m};
    const batch=MacarCreatures.draw(actor,.015,time,false,Math.PI,3,Math.PI,hookPitch,lookPitch);
    return {eyes:actor.muzzle.z,hook:batch.fangs[0].z,data:batch.data.slice()};
  }
  const normal=sample(0,0),level=sample(1.03,0),tracked=sample(1.03,-.09);
  assert(level.eyes>tracked.eyes);
  assert.equal(tracked.eyes,normal.eyes);
  assert(tracked.hook>normal.hook);
  // The Queen is airborne at impact. Check the feet after landing,
  // while the retreat lift is still active.
  m.recovery=.20;
  const landed=sample(0,0,.78),braced=sample(1.03,0,.78);
  assert(braced.eyes>landed.eyes);
  let feet=0;
  for(let i=0;i<landed.data.length;i+=8){
    if(landed.data[i+2]>=.115)continue;
    feet++;
    for(let axis=0;axis<3;axis++)assert.equal(braced.data[i+axis],landed.data[i+axis]);
  }
  assert(feet>0,'expected grounded foot vertices');
});

for(const ms of [415,519])test('Tracked Queen crest clears the compact warning at '+ms+' ms',()=>{
  const {draw}=MacarCreatures,d=3.019,pitch=-.092513535;
  const queen={key:'spiderQueen',size:3.4,x:0,y:0,attack:'Pounce',duration:.52,
    wind:(520-ms)/1000,strikeDistance:2.52};
  function pose(look,curl=1.03,quiet=false){
    const actor={...queen};
    const batch=draw(actor,.015,ms/1000,quiet,Math.PI,d,Math.PI,curl,look);
    return {eyes:actor.muzzle.z,data:batch.data,fangs:batch.fangs};
  }
  const tracked=pose(pitch),level=pose(0),ordinary=pose(0,0);
  assert.deepEqual(pose(pitch,0,true),pose(0,0,true));
  // The retreat brace raises the whole face in level view. The hooks
  // must keep the same position relative to the eyes in either view.
  for(const [i,at] of tracked.fangs.entries()){
    const other=level.fangs[i];
    assert.equal(at.x,other.x);
    assert.equal(at.y,other.y);
    assert(Math.abs((at.z-tracked.eyes)-(other.z-level.eyes))<1e-6);
  }
  // Each side ends in two six-triangle spines. Project their highest
  // vertices at 480×270 against the enlarged warning's lower edge.
  const base=draw({...queen,key:'spider'},0,0,false,0).data.length;
  const side=(tracked.data.length-base)/2;
  for(const end of [base+side,base+2*side]){
    let top=Infinity;
    for(let i=end-36*8;i<end;i+=8){
      assert.equal(level.data[i+1],ordinary.data[i+1]);
      assert(Math.abs((level.data[i+2]-level.eyes)-(ordinary.data[i+2]-ordinary.eyes))<1e-6);
      const angle=Math.atan2(tracked.data[i+2]-1.46,d-tracked.data[i+1]);
      top=Math.min(top,135-223.2*Math.tan(angle-pitch));
    }
    assert(top>92.5&&top<135,'crest above face and below warning, got y='+top);
  }
});
