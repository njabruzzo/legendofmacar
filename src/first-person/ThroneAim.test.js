'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function throne(g=new Expedition(book,null,()=>.5)){
  for(let n=2;n<=10;n++){g.floor.lever=true;g.travel(n);}
  g.s.found.push('holy_hammer','holy_anvil');
  g.addGear('holy_hammer');
  g.s.ix=2;
  g.alert(2);
  for(const m of g.floor.foes[2])m.hp=0;
  g.cleanup();
  const altar=g.items.find(o=>o.act==='ritual');
  const barrel=g.area.props.find(o=>o.name==='Barrel');
  Object.assign(g.p,{x:17.74,y:-2.89,pitch:0});
  assert(g.world.free(g.p.x,g.p.y,.29)&&dist(g.p,altar)<.96);
  g.p.yaw=bearing(g.p,altar);
  assert.equal(g.nearby()?.act,'ritual');
  return {g,altar,barrel};
}

for(const act of ['ritual','smash']){
  test('Search the Throne Room barrel once without triggering '+act,()=>{
    const {g,altar,barrel}=throne();
    if(act==='smash'){
      g.command('use');
      assert.equal(g.altarTeeth,7);
      assert(!g.floor.searched.includes(2));
    }
    const teeth=g.altarTeeth,gold=g.s.bag.gp;
    g.p.yaw=bearing(g.p,barrel);
    assert(g.canReachProp(barrel));
    assert.equal(g.nearby()?.act,'barrel');
    g.command('use');
    assert(g.floor.searched.includes(2));
    assert.equal(g.s.bag.gp,gold+15);
    assert.equal(g.altarTeeth,teeth);
    assert.equal(g.s.smashes,0);
    assert.equal(g.nearby(),null);
    g.command('use');
    assert.equal(g.altarTeeth,teeth);
    assert.equal(g.s.smashes,0);
    g.p.yaw+=.2;
    assert.equal(g.nearby()?.act,act);
    const bag={...g.s.bag};
    g.command('search');
    assert.deepEqual(g.s.bag,bag);
    g.p.yaw=bearing(g.p,altar);
    g.command('use');
    assert.equal(g.s.flags.set,true);
    assert.equal(g.altarTeeth,act==='smash'?6:7);
    assert.equal(g.s.smashes,act==='smash'?1:0);
  });
}

test('Facing the altar lets Macar prepare and strike before searching',()=>{
  const {g}=throne();
  g.command('use');
  assert.equal(g.nearby()?.act,'smash');
  g.command('use');
  assert.equal(g.altarTeeth,6);
  assert(!g.floor.searched.includes(2));
});

const boot=require('./PlayHarness');
for(const act of ['ritual','smash'])for(const barrelFirst of [false,true]){
  test('Refresh '+(barrelFirst?'barrel':act)+' before turning to '+(barrelFirst?act:'barrel'),async()=>{
    const {game:g,frame,listeners,elements}=await boot();
    const {altar,barrel}=throne(g);
    if(act==='smash')g.command('use');
    const aim=(search,ms)=>{
      g.p.yaw=bearing(g.p,search?barrel:altar);
      frame(ms);
      assert.equal(g.nearby()?.act,search?'barrel':act);
    };
    const use=()=>listeners.keydown({key:'e',preventDefault(){}});
    aim(barrelFirst,100);
    const before=elements.prompt.innerHTML;
    aim(!barrelFirst,10);
    assert.equal(elements.prompt.innerHTML,before);
    use();
    assert(!g.floor.searched.includes(2)&&!g.s.smashes);
    assert.equal(!!g.s.flags.set,act==='smash');
    assert.notEqual(elements.prompt.innerHTML,before);
    use();
    assert.equal(g.floor.searched.includes(2),!barrelFirst);
    assert.equal(!!g.s.flags.set,barrelFirst||act==='smash');
    assert.equal(g.s.smashes,barrelFirst&&act==='smash'?1:0);
  });
}
