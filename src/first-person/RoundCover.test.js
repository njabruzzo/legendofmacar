'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const g=new Expedition(book,null,()=>.5);

// A shallow chord through a candle stand used to fit between ray samples.
for(let n=1;n<=10;n++){
  if(n>1){g.floor.lever=true;g.travel(n);}
  const stand=g.world.areas.flatMap(a=>a.props).find(p=>p.name==='Candelabrum_tall');
  for(const offset of [-.0005,.035]){
    const x=stand.x+stand.r+offset;
    const from={x,y:stand.y-1.12},to={x,y:stand.y+1.12};
    assert.ok(g.world.free(from.x,from.y,.35)&&g.world.free(to.x,to.y,.35));
    assert.equal(g.world.clear(from,to),offset>0);
    assert.equal(g.world.clear(to,from),offset>0);
  }
}

// A short segment can end inside the rim. A supply search instead stops
// three centimetres outside it and must still be allowed.
const cask=g.world.areas.flatMap(a=>a.props).find(p=>p.name==='Barrel');
const rim=margin=>({x:cask.x+cask.r+margin,y:cask.y});
assert.equal(g.world.clear(rim(.18),rim(-.01)),false);
assert.equal(g.world.clear(rim(.18),rim(.03)),true);
