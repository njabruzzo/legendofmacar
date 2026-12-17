'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const boot=require('./PlayHarness');

function snapshot(g){
  return JSON.stringify({
    room:g.s.ix,x:g.p.x,y:g.p.y,scout:g.s.scout,
    party:g.s.party.map(a=>a.hp),
    company:g.company.map(a=>a.art).sort(),
    kin:g.s.combat?.kin,
    pursuers:g.mobs.filter(m=>m.mode==='chase').map(m=>[m.art,m.hp,m.x,m.y])
  });
}

for(const hz of [30,60,120])test('Resume withdrawal during a companion cast at '+hz+' Hz',async()=>{
  const id='legendofmacar.underworld.book1.v2';
  const data=new Map();
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  async function resume(){
    const h=await boot({localStorage});
    h.game.rng=()=>.75;
    h.frame();
    return h;
  }
  const g=fresh();
  g.s.ix=12;
  Object.assign(g.p,{x:34,y:16,yaw:Math.PI/2});
  for(const member of g.s.party)member.up=true;
  g.floor.looted.push(1,2,3,4);
  g.s.scout=1;
  data.set(id,JSON.stringify(g.s));

  const walk=async(h,seconds,sprint)=>{
    for(const key of sprint?['w','Shift']:['w'])h.listeners.keydown({key,preventDefault(){}});
    for(let i=0;i<hz*seconds;i++)h.frame(1000/hz);
    h.listeners.pagehide({});
    const next=await resume();
    assert.equal(snapshot(next.game),snapshot(h.game));
    return next;
  };
  const start=await resume();
  const fight=await walk(start,2,false);
  assert.equal(fight.game.s.ix,7);
  assert.ok(fight.game.s.combat);
  fight.game.p.yaw=-Math.PI/2;
  const retreat=await walk(fight,.5,true);
  assert.equal(retreat.game.s.ix,12);
  assert.ok(fight.game.company.some(a=>a.wind&&a.casting));
  const safe=await walk(retreat,3,true);
  assert.ok(!safe.game.s.combat);
  assert.equal(safe.game.s.ix,17);
  assert.equal(new Set(safe.game.company.map(a=>a.art)).size,4);
});
