'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {fresh}=require('./Underworld.test');

for(const [rear,yaw,pitch,steps,expected,reachable] of [
  [false,.115,.05344,0,'orbo',false],
  [false,-.43,.075,0,'pordoom',true],
  [true,.39,-.21,5,'talpor',false]
]){
  test('Opening framed aim identifies '+expected+' without extending reach',()=>{
    const g=fresh();
    g.openingView=true;g.behindMacar=rear;
    for(let i=0;i<steps;i++)g.tick(1/60,{forward:1});
    g.face(yaw,pitch);
    let distant;
    const item=g.nearby(body=>{distant=body;});
    assert.equal((item||distant)?.act,expected);
    assert.equal(!!item,reachable);
    const before=g.allies;
    g.command('use');
    assert.equal(g.allies,before+(reachable?1:0));
    if(reachable)assert(g.s.party[item.origin].up);
  });
}

for(const [rear,yaw,pitch] of [[false,-.52,.06],[true,-.48,-.26]]){
  test('A centred Fendur approach cannot awaken Pordum, rear='+rear,()=>{
    const g=fresh();
    g.openingView=true;g.behindMacar=rear;
    g.face(yaw,pitch);
    let distant;
    assert.equal(g.nearby(body=>{distant=body;}),null);
    assert.equal(distant?.act,'fendur');
    const xp=g.s.xp;
    g.command('use');
    assert.equal(g.allies,0);
    assert.equal(g.s.xp,xp);
  });
}

test('Moving toward the foreground cask does not awaken Talpor',()=>{
  const g=fresh();
  g.openingView=true;
  g.face(.44);
  for(let i=0;i<49;i++)g.tick(1/60,{forward:1});
  const barrel=g.area.props.find(o=>o.name==='Barrel'&&o.h<1);
  g.face(Math.atan2(barrel.x-g.p.x,g.p.y-barrel.y)-g.p.yaw,-.35-g.p.pitch);
  for(let i=0;i<120;i++)g.tick(1/60,{});
  assert(g.aimedDistantProp(barrel));
  assert.equal(g.nearby(),null);
  const xp=g.s.xp;
  g.command('use');
  assert.equal(g.allies,0);
  assert.equal(g.s.xp,xp);
  assert(!g.floor.searched.includes(0));
});
