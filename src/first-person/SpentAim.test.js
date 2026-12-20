'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Floor I · checking a searched barrel leaves Talpor asleep until Macar turns, touch='+coarse,async()=>{
    const {game:g,elements,frame,listeners}=await boot({coarse});
    const use=()=>coarse?listeners.click({target:{closest:()=>({dataset:{cmd:'use'}})},detail:1}):
      listeners.keydown({key:'e',preventDefault(){}});
    const look=yaw=>{g.p.yaw=yaw;frame(100);};
    const bearing=o=>Math.atan2(o.x-g.p.x,g.p.y-o.y);
    Object.assign(g.p,{x:34.97,y:61.7,pitch:-.45});
    const barrel=g.area.props.find(o=>o.name==='Barrel'&&Math.abs(bearing(o))<.01);
    const talpor=g.items.find(o=>o.act==='talpor');
    assert(g.world.free(g.p.x,g.p.y,.33));
    assert(Math.cos(bearing(talpor)-bearing(barrel))<0);
    look(bearing(barrel));
    assert.match(elements.prompt.innerHTML,/Search supplies/);
    use();
    frame(100);
    const bag={...g.s.bag};
    assert(g.spentSupplyInReach());
    assert.equal(elements.prompt.innerHTML,'');
    assert.match(elements.hint.innerHTML,/Supplies already searched/);
    use();
    frame(100);
    assert.equal(g.allies,0);
    assert(talpor.dormant);
    assert.deepEqual({...g.s.bag},bag);
    assert.equal(g.floor.searched.filter(ix=>ix===g.s.ix).length,1);
    for(const yaw of [.2,-.2,bearing(talpor)]){
      look(yaw);
      assert.match(elements.prompt.innerHTML,/Awaken Talpor/);
    }
    use();
    frame(100);
    assert.equal(g.allies,1);
    assert.equal(g.revivals[0].art,'talpor');
  });
}

test('King Hall · repeating a barrel search leaves the tooth and coin until Macar turns',async()=>{
  const {game:g}=await boot();
  g.floor.lever=true;g.travel(2);
  for(const m of g.mobs)m.hp=0;
  g.cleanup();
  const tooth=g.items.find(o=>o.act==='tooth');
  g.s.ix=tooth.ix;
  Object.assign(g.p,{x:49.8,y:13.4,pitch:-.4});
  const face=o=>{g.p.yaw=Math.atan2(o.x-g.p.x,g.p.y-o.y);};
  face(g.area.props.find(o=>o.name==='Barrel'&&o.h<1));
  assert.equal(g.nearby()?.act,'barrel');
  g.command('use');
  const gold=g.s.bag.gp,xp=g.s.xp;
  assert(gold>0);
  g.command('use');
  assert.equal(g.s.bag.gp,gold);
  assert.equal(g.s.xp,xp);
  assert.match(g.message,/already searched/i);
  face(tooth);
  assert.equal(g.nearby()?.act,'tooth');
  g.command('use');
  assert.equal(g.s.bag.gp,gold-1);
  assert.equal(g.s.xp,xp+500);
  assert(g.s.found.includes(g.data.quest.id));
});
