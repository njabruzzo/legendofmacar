'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const boot=require('./PlayHarness');

function hall(g=new Expedition(book,null,()=>.6)){
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=1;
  g.passUnseen(1);
  Object.assign(g.p,{x:34.2,y:29.6,pitch:0});
  const barrel=g.area.props.find(b=>b.name==='Barrel'&&b.h<1);
  const tooth=g.items.find(i=>i.ix===1&&i.act==='tooth');
  g.p.yaw=bearing(g.p,barrel);
  assert(g.world.free(g.p.x,g.p.y,.29)&&g.canReachProp(barrel));
  assert(dist(g.p,tooth)<.96);
  return {g,tooth,barrel};
}

test('Search the aimed barrel before taking the tooth behind Macar',()=>{
  const {g,tooth,barrel}=hall();
  assert.equal(g.nearby().x,barrel.x);
  g.command('use');
  assert(g.floor.searched.includes(1));
  assert(!g.s.found.includes('grond_tooth_electrum_4'));
  assert.equal(g.nearby(),null);
  g.command('use');
  assert(!g.s.found.includes('grond_tooth_electrum_4'));
  g.p.yaw+=.2;
  assert.equal(g.nearby(),tooth);
  g.p.yaw=bearing(g.p,tooth);
  g.command('use');
  assert(g.s.found.includes('grond_tooth_electrum_4'));
});

test('Keep the tooth when turned back, looking past the cask or in combat',()=>{
  const {g,tooth,barrel}=hall();
  g.p.yaw=bearing(g.p,tooth);
  assert.equal(g.nearby(),tooth);
  g.p.yaw=bearing(g.p,barrel)+.2;
  assert.equal(g.nearby(),tooth);
  g.alert(g.mobs[0].ix);
  assert(g.s.combat);
  g.p.yaw=bearing(g.p,barrel);
  assert.equal(g.nearby(),tooth);
});

test('The Bless cue points to the shaman when Macar turns away',async()=>{
  const {game:g,elements,frame}=await boot();
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=g.chief.ix;
  Object.assign(g.p,{x:32,y:37.4});
  g.alert(g.chief.ix);
  const ahead=bearing(g.p,g.shaman);
  for(const [turn,arrow] of [[Math.PI,'↓'],[Math.PI/2,'←'],[0,'↑']]){
    g.p.yaw=ahead+turn;
    frame(75);
    assert(elements.hint.innerHTML.includes(arrow+' Target the shaman to stop Bless'));
  }
  g.breakRally();
  frame(75);
  assert.doesNotMatch(elements.hint.innerHTML,/stop Bless/);
});

for(const searchFirst of [true,false])test('Refresh stale '+(searchFirst?'supply':'tooth')+' prompt',async()=>{
  const {game:g,frame,listeners,elements}=await boot({coarse:true});
  const {tooth,barrel}=hall(g);
  const tap=()=>listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
  g.p.yaw=bearing(g.p,searchFirst?barrel:tooth);
  frame(100);
  const before=elements.prompt.innerHTML;
  g.p.yaw=bearing(g.p,searchFirst?tooth:barrel);
  frame(10);
  assert.equal(elements.prompt.innerHTML,before);
  tap();
  assert(!g.floor.searched.includes(1)&&!g.s.found.includes('grond_tooth_electrum_4'));
  assert.notEqual(elements.prompt.innerHTML,before);
  tap();
  assert.equal(g.floor.searched.includes(1),!searchFirst);
  assert.equal(g.s.found.includes('grond_tooth_electrum_4'),searchFirst);
});

for(const coarse of [false,true])test('Release the chief to interrupt Bless with Rune strike, touch='+coarse,async()=>{
  const {game:g,elements,frame,listeners}=await boot({coarse});
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=g.chief.ix;
  Object.assign(g.p,{x:32,y:37.4});
  g.alert(g.chief.ix);
  g.tick=()=>{};
  g.p.yaw=bearing(g.p,g.chief);
  g.toggleLock();
  frame(90);
  assert.equal(g.locked,g.chief);
  assert.match(elements.hint.innerHTML,coarse?/Tap Release/:/Z · Release/);
  assert.match(elements.hint.innerHTML,/shaman/);
  if(coarse)listeners.pointerdown({pointerType:'touch',pointerId:8,isPrimary:true,
    target:{closest:()=>({dataset:{cmd:'lock'}})}});
  else listeners.keydown({key:'z',preventDefault(){}});
  assert.equal(g.locked,null);
  g.p.yaw=bearing(g.p,g.shaman);
  frame(90);
  assert.match(elements.hint.innerHTML,/↑ Target the shaman to stop Bless/);
  g.command('power',0);
  assert.ok(!g.chiefRally);
});
