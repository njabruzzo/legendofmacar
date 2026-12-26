'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {angle,bearing,dist}=require('./Underworld');

for(const [room,ix,x,y,pitch,index,act] of [
  ['Device Elemental',7,51.475,-4.049,-.098,1,'tools'],
  ['Xorn West',4,4.157,27.974,-.072,0,'barrel']
]){
  function setup(){
    const g=fresh(482);
    for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=ix;
    for(const m of g.mobs)if(m.ix===ix)m.hp=0;
    g.cleanup();
    const crystal=g.area.crystals[index];
    const supply=g.area.tools||g.area.props.find(o=>o.name==='Barrel');
    Object.assign(g.p,{x,y,pitch});
    g.p.yaw=bearing(g.p,crystal);
    const offset=Math.abs(angle(g.p.yaw-bearing(g.p,supply)));
    assert(g.world.free(x,y,.33)&&!g.approach());
    assert(g.aimedDistantProp(crystal,Infinity)&&g.sightsStone(crystal,0,0,1.5));
    assert(g.canReachProp(supply)&&dist(g.p,supply)*Math.sin(offset)>.65);
    assert(!g.floor.searched.includes(ix));
    g.rng=()=>0; // A search grants one timber on this roll.
    return {g,supply,timber:g.s.bag.timber};
  }

  test(room+' · sighting distant shards preserves the room search',()=>{
    const {g,timber}=setup();
    const target=g.nearby();
    g.command('use');
    assert(!g.floor.searched.includes(ix));
    assert.equal(g.s.bag.timber,timber);
    assert.equal(target,null);
  });

  for(const mode of ['direct aim','level aim','explicit Search']){
    test(room+' · '+mode+' keeps the single search available',()=>{
      const {g,supply,timber}=setup();
      if(mode==='direct aim')g.p.yaw=bearing(g.p,supply);
      if(mode==='level aim')g.p.pitch=0;
      if(mode!=='explicit Search')assert.equal(g.nearby()?.act,act);
      g.command(mode==='explicit Search'?'search':'use');
      assert(g.floor.searched.includes(ix));
      assert.equal(g.s.bag.timber,timber+1);
      g.command('search');
      assert.equal(g.s.bag.timber,timber+1);
    });
  }
}
