'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {angle,bearing,dist}=require('./Underworld');

function lair(rear=false,combat=false){
  const g=fresh(482);
  for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=3;
  g.alert(3);
  if(!combat){
    for(const m of g.floor.foes[3])m.hp=0;
    g.cleanup();
    assert(!g.approach());
  }
  const crystal=g.area.crystals[0],hammer=g.items.find(o=>o.act==='hammer');
  Object.assign(g.p,rear?{x:16.4,y:-2.2}:{x:18,y:-3},{pitch:-.1});
  g.p.yaw=bearing(g.p,crystal);
  assert(g.world.free(g.p.x,g.p.y,.33));
  assert(g.aimedDistantProp(crystal,Infinity)&&g.sightsStone(crystal,0,0,1.5));
  const d=dist(g.p,hammer),offset=Math.abs(angle(g.p.yaw-bearing(g.p,hammer)));
  if(rear)assert(d<.96&&offset>Math.PI/2);
  else{
    assert(d<2.7&&offset>.35&&offset<.67);
    assert(g.eyeZ+Math.tan(g.p.pitch)*d*Math.cos(offset)>hammer.z+1.356);
  }
  assert.equal(!!g.s.combat,combat);
  return {g,hammer};
}

for(const rear of [false,true]){
  test('VIII · sighting the west crystal leaves the Holy Hammer '+(rear?'behind':'ahead')+' untouched',()=>{
    const {g}=lair(rear),target=g.nearby();
    g.command('use');
    assert(!g.s.found.includes('holy_hammer')&&!g.s.gear.includes('holy_hammer'));
    assert.equal(target,null);
  });
}

for(const mode of ['level','direct','guarded']){
  test('VIII · '+mode+' Use keeps the Holy Hammer prompt',()=>{
    const {g,hammer}=lair(false,mode==='guarded');
    if(mode==='level')g.p.pitch=0;
    if(mode==='direct')g.p.yaw=bearing(g.p,hammer);
    assert.equal(g.nearby()?.act,'hammer');
    g.command('use');
    if(mode==='guarded')assert.match(g.message,/guarded/i);
    for(const list of [g.s.found,g.s.gear])assert.equal(list.includes('holy_hammer'),mode!=='guarded');
  });
}
