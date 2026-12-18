'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const [name,act,x,y] of [
  ['Barrel','barrel',16.8,-5.55],
  ['Candelabrum_tall','candle',15.25,-5.25]
]){
  function shrine(){
    const g=new Expedition(book,null,()=>.5);
    for(let n=2;n<=5;n++){g.floor.lever=true;g.travel(n);}
    g.s.ix=5;
    g.passUnseen(5);
    const panel=g.items.find(i=>i.ix===5&&i.act==='panel');
    const prop=g.area.props.find(b=>b.name===name);
    Object.assign(g.p,{x,y,pitch:0});
    g.p.yaw=bearing(g.p,prop);
    assert(g.world.free(x,y,.29)&&g.canReachProp(prop));
    assert(dist(g.p,panel)<.96);
    assert(Math.cos(g.p.yaw-bearing(g.p,panel))<0);
    return {g,panel,prop};
  }

  test('Priestess Shrine targets the aimed '+act+' before the seal behind Macar',()=>{
    const {g,panel,prop}=shrine();
    g.p.yaw=bearing(g.p,panel);
    assert.equal(g.nearby(),panel);
    g.p.yaw=bearing(g.p,prop)+.2;
    assert.equal(g.nearby(),panel);
    g.p.yaw=bearing(g.p,prop);
    assert.equal(g.nearby()?.act,act);
    g.command('use');
    assert(!g.floor.open[5]);
    if(act==='barrel'){
      assert(g.floor.searched.includes(5));
      assert.equal(g.nearby(),panel);
    }else assert.deepEqual(g.fx.candle,g.candleClue());
    g.p.yaw=bearing(g.p,panel);
    g.command('use');
    assert(g.floor.open[5]);
  });

  test('Pursuit in Priestess Shrine keeps the seal available beside the '+act,()=>{
    const {g,panel}=shrine();
    g.alert(g.mobs[0].ix);
    assert(g.s.combat);
    assert.equal(g.nearby(),panel);
  });
}
