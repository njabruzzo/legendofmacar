'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {bearing,dist}=require('./Underworld');
const boot=require('./PlayHarness');

for(const [floor,act,title,x,y] of [
  [8,'hammer','Holy Hammer',17.9,-2.65],
  [9,'anvil','Holy Anvil',33.74,-2.89]
]){
  const id='holy_'+act;
  async function lair(coarse){
    const {game:g,elements,frame,listeners}=await boot({coarse});
    for(let n=2;n<=floor;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=3;
    g.alert(3);
    const barrel=g.area.props.find(o=>o.name==='Barrel'&&(floor===9||o.h<1));
    Object.assign(g.p,{x,y,pitch:0});
    g.p.yaw=bearing(g.p,barrel);
    assert(g.world.free(g.p.x,g.p.y,.29)&&g.canReachProp(barrel));
    assert(g.s.combat);
    assert.notEqual(g.nearby()?.act,'barrel');
    for(const m of g.floor.foes[3])m.hp=0;
    g.cleanup();
    const relic=g.items.find(o=>o.act===act);
    assert(dist(g.p,relic)<.96);
    frame(80);frame(80);
    function use(){
      if(coarse)listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1});
      else listeners.keydown({key:'e',preventDefault(){}});
      frame(80);
    }
    return {g,relic,use,prompt:elements.prompt};
  }

  for(const coarse of [false,true]){
    test('Search the barrel before claiming the '+title+' on '+(coarse?'touch':'keyboard'),async()=>{
      const {g,relic,use,prompt}=await lair(coarse);
      assert.match(prompt.innerHTML,/aria-label="Search supplies"/);
      use();
      assert(g.floor.searched.includes(3));
      assert(!g.s.found.includes(id));
      assert.match(prompt.innerHTML,new RegExp('aria-label="Claim the '+title+'"'));
      g.p.yaw=bearing(g.p,relic);
      use();
      assert(!g.items.some(o=>o.act===act));
      g.command('use');
      assert.equal(g.s.found.filter(item=>item===id).length,1);
      if(act==='hammer')assert.equal(g.s.gear.filter(item=>item===id).length,1);
    });
  }

  test('Turning back or looking past the barrel keeps the '+title+' available',async()=>{
    const {g,relic}=await lair(false);
    g.p.yaw+=.2;
    assert.equal(g.nearby()?.act,act);
    g.p.yaw=bearing(g.p,relic);
    assert.equal(g.nearby()?.act,act);
    g.command('use');
    assert(g.s.found.includes(id));
    assert(!g.floor.searched.includes(3));
  });
}
