'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {fresh}=require('./Underworld.test');
const {bearing,dist}=require('./Underworld');

for(const [floor,ix,x,y] of [[1,15,-1.8,-4.09],[2,9,67.47,49.5],[2,25,66.95,81.5]]){
  test('Floor '+floor+' room '+ix+' · aiming at the pick shaft leaves the nearby seal closed',()=>{
    const g=fresh();
    if(floor===2){g.floor.lever=true;g.travel(2);}
    g.s.ix=ix;
    if(g.hostile(g.room))g.passUnseen(ix);
    const pick=g.area.tools,seal=g.items.find(o=>o.ix===ix&&o.act==='panel');
    Object.assign(g.p,{x,y});
    const d=dist(g.p,pick);
    // Aim 28.3 cm right of centre and 48 cm up the painted tools.
    g.p.yaw=bearing(g.p,pick)+Math.asin(.283/d);
    const pitch=Math.atan2(g.area.z+.48-g.eyeZ,Math.sqrt(d*d-.283*.283));
    g.p.pitch=pitch;
    assert(g.world.free(x,y,.33)&&d>4&&g.aimedDistantProp(pick,6)&&g.aimedAtPickEdge(pick));
    assert(dist(g.p,seal)<2.4&&Math.abs(g.p.yaw-bearing(g.p,seal))>.45);
    assert.equal(g.nearby(),null);
    assert.equal(g.distantSupply(),'tools');
    g.command('use');
    assert(!g.floor.open[ix]&&!g.floor.searched.includes(ix));
    g.p.pitch=0;
    assert.equal(g.nearby()?.act,'panel');
    g.p.pitch=pitch;
    g.p.yaw=bearing(g.p,seal);
    assert.equal(g.nearby()?.act,'panel');
    g.command('use');
    assert(g.floor.open[ix]&&!g.floor.searched.includes(ix));
  });
}
