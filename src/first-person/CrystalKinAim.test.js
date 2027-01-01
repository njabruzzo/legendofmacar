'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

async function setup(coarse,x=29.1){
  const {game:g,frame,elements,listeners}=await boot({coarse});
  const crystal=g.area.crystals.find(c=>c.x<g.area.x);
  const brother=g.items.find(o=>o.act==='fendur');
  const bearing=o=>Math.atan2(o.x-g.p.x,g.p.y-o.y);
  Object.assign(g.p,{x,y:61.8,pitch:-.22});
  g.p.yaw=bearing(crystal);
  frame(100);
  assert(g.world.free(x,g.p.y,.33)&&g.world.clear(g.p,crystal));
  assert(g.sightsStone(crystal,0,0,1.5)&&!g.approach());
  assert(Math.hypot(x-brother.x,g.p.y-brother.y)<.96);
  assert(Math.cos(bearing(brother)-g.p.yaw)<0,'Fendur is behind Macar');
  const use=()=>coarse?listeners.click({detail:1,target:{closest:()=>({dataset:{cmd:'use'}})}}):
    listeners.keydown({key:'e',preventDefault(){}});
  return {g,frame,elements,crystal,brother,bearing,use};
}

for(const coarse of [false,true]){
  test('Deep Seam · aiming beyond reach at the west crystal leaves Fendur asleep, touch='+coarse,async()=>{
    const {g,elements,crystal,brother,use}=await setup(coarse);
    assert(!g.canReachProp(crystal)&&g.aimedDistantProp(crystal));
    const xp=g.s.xp,bag=JSON.stringify(g.s.bag);
    const target=g.nearby(),prompt=elements.prompt.innerHTML;
    use();
    assert.equal(g.allies,0);
    assert.equal(g.revivals.length,0);
    assert(brother.dormant);
    assert.equal(g.s.xp,xp);
    assert.equal(JSON.stringify(g.s.bag),bag);
    assert(!g.floor.searched.includes(0)&&!g.floor.open[0]);
    assert.equal(target,null);
    assert.doesNotMatch(prompt,/Awaken/);
  });

  test('Deep Seam · closer aim still sounds the west crystal, touch='+coarse,async()=>{
    const {g,elements,crystal,use}=await setup(coarse,28.95);
    assert(g.canReachProp(crystal));
    assert.equal(g.nearby()?.act,'stone');
    assert.match(elements.prompt.innerHTML,/Sound the stone/);
    const xp=g.s.xp;
    use();
    assert(elements.modal.open);
    assert.match(elements.modal.innerHTML,/The answering stone/);
    assert.equal(g.allies,0);
    assert.equal(g.s.xp,xp);
  });

  for(const direct of [true,false])test('Deep Seam · Fendur remains available by '+
    (direct?'direct aim':'level proximity')+', touch='+coarse,async()=>{
    const {g,frame,elements,brother,bearing,use}=await setup(coarse);
    if(direct)g.p.yaw=bearing(brother);
    else g.p.pitch=0;
    frame(100);
    assert.equal(g.nearby()?.act,'fendur');
    assert.match(elements.prompt.innerHTML,/Awaken Fendur/);
    const xp=g.s.xp;
    use();
    assert.equal(g.allies,1);
    assert.equal(g.revivals[0].art,'fendur');
    assert.equal(g.s.xp,xp+250);
  });
}
