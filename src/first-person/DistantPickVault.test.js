'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [true,false])for(const rear of [true,false]){
  test('Aiming at the distant pick leaves the open vault untouched, touch='+coarse+', rear='+rear,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    const ix=13;
    g.s.ix=ix;
    g.floor.visited.push(ix);
    g.floor.open[ix]=true;
    g.refresh();
    g.behindMacar=rear;
    const pick=g.area.tools,vault=g.items.find(o=>o.ix===ix&&o.act==='vault');
    const p=g.p;
    const aim=o=>{p.yaw=Math.atan2(o.x-p.x,p.y-o.y);};
    Object.assign(p,{x:69.035,y:16.2,pitch:-.356});
    aim(pick);
    frame(80);frame(80);
    assert.ok(g.world.free(p.x,p.y,.33)&&g.sightsStone(pick,0,0,.96));
    assert.equal(g.distantSupply(),'tools');
    const gold=g.s.bag.gp;
    g.command('use');
    assert.equal(g.s.bag.gp,gold);
    assert.ok(!g.floor.vaults[ix]&&!g.floor.searched.includes(ix));
    assert.match(elements.hint.innerHTML,/Move closer to search tools/);
    p.pitch=0;
    assert.equal(g.nearby()?.act,'vault');
    p.pitch=-.356;
    aim(vault);
    g.command('use');
    assert.equal(g.floor.vaults[ix],true);
  });
}
