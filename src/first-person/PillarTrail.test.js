'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

function face(g,pillar){
  Object.assign(g.p,{x:pillar.x+1.6,y:pillar.y,yaw:-Math.PI/2,pitch:0});
}

for(const coarse of [false,true])test('Pillar shares the room search and preserves the marker, touch='+coarse,async()=>{
  const {game:g,listeners:l,elements:{modal},frame}=await boot({coarse});
  const click=(cmd,arg)=>l.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
  const use=()=>{
    if(coarse)return click('use');
    l.keydown({key:'e',preventDefault(){}});
    l.keyup({key:'e'});
  };
  g.s.ix=5;
  face(g,g.area.props.find(o=>o.name==='Column_Broken'));
  g.floor.pin=3;
  g.refresh();
  frame();
  g.rng=()=>.5;
  const before=JSON.stringify(g.s.bag);
  use();
  assert.match(modal.innerHTML,/Broken pillar/);
  assert.match(modal.innerHTML,/Search this room/);
  assert.equal(JSON.stringify(g.s.bag),before);
  click('close');
  click('stoneSearch','5');
  use();
  click('stoneSearch','6');
  assert(!g.floor.searched.includes(5));
  click('stoneSearch','5');
  assert.equal(modal.open,false);
  assert(g.floor.searched.includes(5));
  assert.equal(g.fx.die,11);
  const bag=JSON.stringify(g.s.bag);
  assert.notEqual(bag,before);
  click('stoneSearch','5');
  g.command('search');
  use();
  assert.equal(g.floor.pin,3);
  assert.equal(JSON.stringify(g.s.bag),bag);
  assert.match(modal.innerHTML,/Replace compass marker/);
  assert.doesNotMatch(modal.innerHTML,/Search this room/);
  const next=g.fx.stone.ix;
  click('pin',String(next));
  assert.equal(g.floor.pin,next);
  g.floor.searched=g.rooms.map(r=>r.ix);
  use();
  assert.match(modal.innerHTML,/every supply cache/);
  assert.doesNotMatch(modal.innerHTML,/Search this room|compass marker/);
});

test('Every broken pillar can be sounded after clearing its room',async()=>{
  const {game:g}=await boot();
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    g.s.combat=null;
    g.mobs=[];
    g.floor.cleared=g.rooms.map(r=>r.ix);
    g.refresh();
    let count=0;
    for(const a of g.world.areas){
      const p=a.props.find(o=>o.name==='Column_Broken');
      if(!p)continue;
      count++;
      g.s.ix=a.ix;
      face(g,p);
      assert(g.world.free(g.p.x,g.p.y,.29));
      assert.equal(g.nearby()?.label,'Sound the pillar');
      g.p.yaw+=.2;
      assert.notEqual(g.nearby()?.label,'Sound the pillar');
      face(g,p);
      g.s.combat={};
      assert.notEqual(g.nearby()?.label,'Sound the pillar');
      g.s.combat=null;
    }
    assert(count>0);
  }
});

test('A deliberate look at the west crystal leaves Fendur asleep behind Macar',async()=>{
  const {game:g}=await boot();
  Object.assign(g.p,{x:28.96,y:61.8});
  const c=g.area.crystals[0],kin=g.items.find(o=>o.act==='fendur');
  const faceTarget=o=>Math.atan2(o.x-g.p.x,g.p.y-o.y);
  g.p.yaw=faceTarget(c)+.2;
  assert.equal(g.nearby(),kin);
  g.p.yaw=faceTarget(c);
  assert.equal(g.nearby()?.act,'stone');
  g.command('use');
  assert(!g.s.party[2].up);
  g.p.yaw=faceTarget(kin);
  assert.equal(g.nearby(),kin);
});
