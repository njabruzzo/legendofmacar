'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {bearing}=require('./Underworld');
const {pose,timing}=require('./Maul');

for(const quiet of [false,true])for(const interrupt of [false,true]){
  test('Repeated digging keeps the current stroke, quiet='+quiet+', attack='+interrupt,()=>{
    const g=fresh(),site=g.items.find(a=>a.act==='dig');
    g.s.ix=site.ix;
    const area=g.world.areas[site.ix];
    Object.assign(g.p,{x:area.x,y:area.y,yaw:bearing(area,site)});
    const gold=g.s.bag.gp;
    const head=()=>pose({digging:g.timers.dig,quiet}).head;
    g.command('use');
    for(let i=0;i<15;i++)g.tick(.01);
    const start=head();
    for(let i=2;i<=3;i++){
      g.command('use');
      assert.equal(g.fx.dig.stage,i);
      assert(Math.hypot(head().x-start.x,head().y-start.y)<1e-8);
    }
    assert.equal(g.s.bag.gp,gold+6);
    if(interrupt){
      g.command('attack');
      assert.equal(g.timers.swing,timing.duration);
      assert.equal(g.timers.dig,0);
    }else{
      for(let i=0;i<2;i++){
        for(let j=0;j<42;j++)g.tick(.01);
        assert(Math.hypot(head().x-start.x,head().y-start.y)<1e-8);
      }
      for(let i=0;i<28;i++)g.tick(.01);
      assert.equal(g.timers.dig,0);
    }
    assert.equal(g.s.bag.gp,gold+6);
  });
}
