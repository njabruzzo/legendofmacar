'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const rear of [false,true])for(const searched of [false,true]){
  test('Barrel aim protects the Widow’s Walk vault, touch='+coarse+', rear='+rear+', searched='+searched,async()=>{
    const {game:g,frame}=await boot({coarse});
    const ix=10;
    g.s.ix=ix;
    g.floor.visited.push(ix);
    g.floor.open[ix]=true;
    if(searched)g.floor.searched.push(ix);
    g.passUnseen(ix);
    g.refresh();
    g.behindMacar=rear;
    const cask=g.area.props.filter(o=>o.name==='Barrel')[1];
    const vault=g.items.find(o=>o.ix===ix&&o.act==='vault'),p=g.p;
    const aim=o=>{p.yaw=Math.atan2(o.x-p.x,p.y-o.y);};
    Object.assign(p,{x:16.1,y:-5.165,pitch:-.266});
    aim(cask);
    frame(80);frame(80);
    assert.ok(g.world.free(p.x,p.y,.33)&&g.aimedAtCask(cask,0));
    assert.equal(g.distantSupply(),'supplies');
    const gold=g.s.bag.gp;
    g.command('use');
    assert.equal(g.s.bag.gp,gold);
    assert.ok(!g.floor.vaults[ix]);
    assert.equal(g.floor.searched.includes(ix),searched);
    p.pitch=0;
    assert.equal(g.nearby()?.act,'vault');
    p.pitch=-.266;
    aim(vault);
    g.command('use');
    assert.equal(g.floor.vaults[ix],true);
  });
}
