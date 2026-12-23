'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Floor I · sound the crystal without pressing the seal behind Macar, touch='+coarse,async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse});
    const tap=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    const use=()=>coarse?tap('use'):listeners.keydown({key:'e',preventDefault(){}});
    const look=yaw=>{g.p.yaw=yaw;frame(100);};
    const bearing=o=>Math.atan2(o.x-g.p.x,g.p.y-o.y);
    Object.assign(g.p,{x:26.64,y:63.27,yaw:0,pitch:-.35});
    for(const reload of [false,true]){
      if(reload){
        g.s=JSON.parse(JSON.stringify(g.s));
        g.reload();
      }
      const seal=g.items.find(o=>o.ix===0&&o.act==='panel');
      const crystal=g.area.crystals.find(o=>Math.abs(bearing(o))<.01);
      assert(g.world.free(g.p.x,g.p.y,.33));
      assert(Math.cos(bearing(seal)-bearing(crystal))<0);
      look(bearing(crystal)+.2);
      assert.equal(g.nearby()?.act,'panel','An off-axis crystal leaves the seal accessible');
      look(bearing(crystal));
      assert(g.canReachProp(crystal));
      assert.equal(g.nearby()?.act,'stone');
      assert.match(elements.prompt.innerHTML,/Sound the stone/);
      use();
      assert(elements.modal.open);
      assert.match(elements.modal.innerHTML,/The answering stone/);
      assert(!g.floor.open[0]);
      tap('close');
    }
    look(bearing(g.items.find(o=>o.ix===0&&o.act==='panel')));
    assert.match(elements.prompt.innerHTML,/Press the glowing seal/);
    use();
    assert.equal(g.floor.open[0],true);
  });
}

test('Deep Seam · sound the west crystal without opening the seal beside Macar',async()=>{
  const {game:g}=await boot();
  Object.assign(g.p,{x:27.09,y:63.82,yaw:-.223502,pitch:-.285});
  const seal=g.items.find(o=>o.ix===0&&o.act==='panel');
  const toward=Math.atan2(seal.x-g.p.x,g.p.y-seal.y);
  assert(g.world.free(g.p.x,g.p.y,.33)&&Math.cos(toward-g.p.yaw)>0);
  const xp=g.s.xp;
  assert.equal(g.nearby()?.act,'stone');
  g.command('use');
  assert(g.fx.stone);
  assert(!g.floor.open[0]&&!g.floor.vaults[0]);
  assert.equal(g.s.xp,xp);
  g.p.yaw=-.42;
  assert.equal(g.nearby()?.act,'panel');
  g.p.yaw=toward;
  assert.equal(g.nearby()?.act,'panel');
  g.command('use');
  assert.equal(g.floor.open[0],true);
});
