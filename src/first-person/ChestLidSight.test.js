'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const chase of [false,true]){
  test('III Strongroom · a foreground chest shields the distant cask, chase='+chase,async()=>{
    const {game:g}=await boot();
    for(const floor of [2,3]){g.floor.lever=true;g.travel(floor);}
    g.s.ix=12;
    const chest=g.items.find(o=>o.ix===12&&o.act==='chest');
    const p=g.p;
    Object.assign(p,{x:62.22,y:32.15,yaw:.998021103031595,pitch:-.09});
    g.behindMacar=chase;
    g.tick(.05,{sneak:true});
    assert(g.world.free(p.x,p.y,.33)&&g.world.clear(g.area,p,.33));
    const offset=Math.abs(Math.atan2(chest.x-p.x,p.y-chest.y)-p.yaw);
    assert(offset>.15,'Outside direct chest aim');
    assert(g.farAltarCask()&&g.rearViewClear(g.behindCamera()));
    assert.equal(g.nearby(),chest);
    if(chase){
      // The centre plane misses the lid, but the descending ray clips its far edge.
      const depth=Math.hypot(chest.x-p.x,chest.y-p.y)*Math.cos(offset);
      assert(g.sightAt(depth).height-chest.z>1);
      p.pitch=-.05;
    }else{
      // Standing raises the same ray over the lid.
      g.tick(.05,{});
    }
    assert(g.farAltarCask());
    if(chase)assert(g.rearViewClear(g.behindCamera()));
    assert.equal(g.nearby(),null);
    g.command('use');
    assert(!g.floor.looted.includes(12)&&!g.floor.searched.includes(12));

    p.pitch=-.09;
    g.tick(.05,{sneak:true});
    g.command('use');
    assert(g.floor.looted.includes(12)&&!g.floor.searched.includes(12));
  });
}
