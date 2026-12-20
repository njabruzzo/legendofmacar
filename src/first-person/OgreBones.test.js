'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

async function cave(coarse){
  const {game:g,elements,frame,listeners}=await boot({coarse});
  for(let n=2;n<=4;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=4;
  const pile=g.area.props.find(o=>o.name==='Bones'),seal=g.area.secret;
  Object.assign(g.p,{x:-.5,y:36,pitch:-.55});
  function look(bones,ms){
    const target=bones?pile:seal;
    g.p.yaw=Math.atan2(target.x-g.p.x,g.p.y-target.y);
    frame(ms);
  }
  function use(){
    if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
    else listeners.keydown({key:'e',preventDefault(){}});
    frame(80);
  }
  assert.equal(g.room.name,'Ogre Cave');
  assert(g.world.free(g.p.x,g.p.y,.29));
  g.p.yaw=Math.atan2(pile.x-g.p.x,g.p.y-pile.y);
  assert.equal(g.nearby()?.act,'panel');
  g.command('use');
  assert.match(g.message,/guarded/);
  assert(!g.floor.open[4]&&!g.fx.remains);
  for(const foe of g.floor.foes[4])foe.hp=0;
  g.cleanup();
  look(true,100);
  assert(g.canReachProp(pile));
  return {g,elements,look,use};
}

test('Ogre Cave · examine the bones without opening the vault behind Macar',async()=>{
  const {g}=await cave(false);
  const yaw=g.p.yaw;
  for(const sign of [-1,1]){
    g.p.yaw=yaw+sign*.151;
    assert.equal(g.nearby()?.act,'panel');
    g.p.yaw=yaw+sign*.149;
    assert.equal(g.nearby()?.act,'remains');
  }
  g.p.yaw=yaw;
  const before=JSON.stringify(g.s);
  g.command('use');
  assert(!g.floor.open[4]);
  assert.equal(g.fx.remains?.ix,4);
  assert.equal(JSON.stringify(g.s),before);
});

test('Ogre Cave · a pursuit keeps the seal guarded from either direction',async()=>{
  const {g}=await cave(false);
  const yaw=g.p.yaw,seal=g.area.secret;
  g.alert(5);
  assert(g.s.combat);
  for(const direction of [yaw,Math.atan2(seal.x-g.p.x,g.p.y-seal.y)]){
    g.p.yaw=direction;
    assert.equal(g.nearby()?.act,'panel');
    g.command('use');
    assert.match(g.message,/guarded/);
    assert(!g.floor.open[4]&&!g.fx.remains);
  }
});

test('Ogre Cave · bones beyond the seal retain the ordinary aim tolerance',async()=>{
  const {g}=await cave(false);
  Object.assign(g.p,{x:-2.24,y:33.3});
  assert(g.world.free(g.p.x,g.p.y,.29));
  for(const sign of [-1,1]){
    g.p.yaw=Math.PI+sign*.549;
    assert.equal(g.nearby()?.act,'remains');
    g.p.yaw=Math.PI+sign*.551;
    assert.equal(g.nearby(),null);
  }
});

for(const coarse of [false,true])for(const bones of [false,true]){
  test('Ogre Cave · turn to '+(bones?'bones':'seal')+' on '+(coarse?'touch':'keyboard'),async()=>{
    const {g,elements,look,use}=await cave(coarse);
    look(!bones,100);
    const before=elements.prompt.innerHTML;
    assert(before.includes(bones?'Press the glowing seal':'Examine bones'));
    look(bones,10);
    assert.equal(elements.prompt.innerHTML,before);
    use();
    assert(!elements.modal.open&&!g.floor.open[4]);
    assert(elements.prompt.innerHTML.includes(bones?'Examine bones':'Press the glowing seal'));
    use();
    assert.equal(!!g.floor.open[4],!bones);
    assert.equal(!!elements.modal.open,bones);
    if(bones)assert.equal(elements.modal.className,'remains');
  });
}
