'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {fresh}=require('./Underworld.test');
const {bearing}=require('./Underworld');

function prepare(smashes){
  const g=fresh();
  function use(act){
    const a=g.items.find(o=>o.act===act);
    g.s.ix=a.ix;
    Object.assign(g.p,{x:a.x,y:a.y+1.2,yaw:0});
    assert.equal(g.nearby(),a);
    g.command('use');
  }
  for(let n=1;n<=10;n++){
    for(const m of g.mobs)m.hp=0;
    g.cleanup();
    if(n<=7&&n%2===0)use('tooth');
    if(n===8)use('hammer');
    if(n===9)use('anvil');
    if(n<10){g.floor.lever=true;g.travel(n+1);}
  }
  const altar=g.items.find(o=>o.act==='ritual');
  g.s.ix=altar.ix;
  if(smashes){
    use('ritual');
    for(let i=0;i<smashes;i++)use('smash');
  }
  Object.assign(g.p,{x:17.752059807,y:-2.944870828,pitch:-.35});
  const cask=g.area.props.find(o=>o.name==='Barrel');
  return {g,altar,cask};
}

for(const smashes of [0,6]){
  const act=smashes?'smash':'ritual';
  for(const offset of [.16,-.22,.22])test('Barrel aim '+offset+' leaves '+act+' behind Macar alone',()=>{
    const {g,altar,cask}=prepare(smashes);
    g.p.yaw=bearing(g.p,cask)+offset;
    assert(g.world.free(g.p.x,g.p.y,.29));
    assert(Math.cos(g.p.yaw-bearing(g.p,altar))<0);
    assert(g.canReachProp(cask)&&g.aimedAtCask(cask,Math.abs(offset)));
    assert.equal(g.nearby()?.act,'barrel');
    g.command('use');
    assert(g.floor.searched.includes(altar.ix));
    g.command('use');
    assert.equal(g.s.smashes,smashes);
    assert.equal(!!g.s.flags.set,!!smashes);
    assert(!g.s.won);
    assert.match(g.message,/Supplies already searched/);
  });

  test('Turning directly to the altar still allows '+act,()=>{
    const {g,altar}=prepare(smashes);
    g.p.yaw=bearing(g.p,altar);
    assert.equal(g.nearby()?.act,act);
    g.command('use');
    assert(g.s.flags.set);
    assert.equal(g.s.won,smashes===6);
    assert(!g.floor.searched.includes(altar.ix));
  });
}

test('Level aim and looking past the barrel keep the altar shortcut',()=>{
  const {g,cask}=prepare(6);
  g.p.yaw=bearing(g.p,cask)+.16;
  g.p.pitch=0;
  assert.equal(g.nearby()?.act,'smash');
  g.p.pitch=-.35;
  g.p.yaw=bearing(g.p,cask)+.3;
  assert.equal(g.nearby()?.act,'smash');
});
