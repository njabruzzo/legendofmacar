'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const pursuit of [false,true])for(const side of [-1,1]){
  test('Bronze Hall bowl '+side+' with a seal behind Macar, pursuit '+pursuit,()=>{
    const g=new Expedition(book,null,()=>.6);
    g.floor.lever=true;
    g.travel(2);
    g.s.ix=2;
    const panel=g.items.find(item=>item.ix===2&&item.act==='panel');
    const bowl=g.area.props.find(b=>b.brazier&&(b.x-g.area.x)*side>0);
    // Step back from the bowl until the seal is inside the proximity radius.
    const step=2.25/Math.SQRT2;
    Object.assign(g.p,{x:bowl.x-side*step,y:bowl.y+step,pitch:0});
    assert.ok(g.world.free(g.p.x,g.p.y,.29));
    assert.ok(dist(g.p,panel)<.96);
    if(pursuit){
      g.alert(13);
      g.tick(.025,{});
      assert.ok(g.s.combat);
    }
    g.s.focus=1;
    g.p.yaw=bearing(g.p,panel);
    assert.equal(g.nearby(),panel);
    g.p.yaw=bearing(g.p,bowl);
    assert.equal(g.brazierInReach(),bowl);
    g.s.focus=3;
    assert.equal(g.nearby(),panel);
    g.s.focus=1;
    g.p.yaw+=.2;
    assert.equal(g.nearby(),panel);
    g.p.yaw=bearing(g.p,bowl);
    assert.equal(g.nearby()?.act,'brazier');
    g.command('use');
    assert.equal(g.s.focus,2);
    assert.equal(g.floor.spentBraziers[2],true);
    assert.ok(!g.floor.open[2]);
    assert.equal(g.nearby(),panel);
  });
}
