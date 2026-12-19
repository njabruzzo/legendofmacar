'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const reload=g=>new Expedition(book,JSON.parse(JSON.stringify(g.s)));
const sites=g=>g.items.filter(item=>item.act==='dig');
function approach(g,item){
  const a=g.world.areas[item.ix];
  g.s.ix=a.ix;
  Object.assign(g.p,{x:a.x,y:a.y,yaw:bearing(a,item)});
  assert.equal(g.nearby(),item);
}
let g=new Expedition(book);
assert.equal(g.nearby().act,'pordoom');
const [site]=sites(g);
assert.equal(site.ix,1);
assert.equal(g.guide.goal.act,'pordoom');
g.command('pin',site.ix);
assert.equal(g.guide.goal,g.world.areas[site.ix],'Pins lead to the room, not the cache');
g.command('pin',site.ix);
approach(g,site);
g.p.y-=1;
g.p.yaw=bearing(g.p,site);
assert(!g.nearby(),'Digging requires standing within reach');
approach(g,site);
const {gp,ironstone}=g.s.bag;
g.s.combat={round:0};
g.command('use');
assert(!g.fx.dig);
g.s.combat=null;
g.p.yaw+=Math.PI;g.command('use');
assert(!g.fx.dig);
g.p.yaw-=Math.PI;
for(let stage=1;stage<=3;stage++){
  assert.equal(g.nearby().stage,stage-1);
  assert.equal(g.s.bag.gp,gp);
  assert.equal(g.s.bag.ironstone,ironstone);
  g.command('use');
  assert.equal(g.fx.dig.stage,stage);
  assert(g.timers.dig>0);
  g=reload(g);
}
assert(!sites(g).length);
assert(g.items.some(item=>item.act==='dug'));
assert(!g.nearby(),'Excavated ground no longer prompts for interaction');
g.command('use');
assert.equal(g.s.bag.gp,gp+6);
assert.equal(g.s.bag.ironstone,ironstone+1);
assert(!g.fx.dig);
for(let n=2;n<=10;n++){
  g.floor.lever=true;g.travel(n);
  assert.equal(sites(g).length,[2,3,4,7,8].includes(n)?1:0);
  for(const item of sites(g)){
    assert(g.world.free(item.x,item.y,.9));
    assert(g.items.every(o=>o===item||dist(item,o)>1.8));
    approach(g,item);
    assert(g.hostile(g.room));
    g.command('use');
    assert(!g.fx.dig);
    g.floor.cleared.push(item.ix);
    g.command("use");
    assert(!g.fx.dig,"A clear marker cannot remove live defenders");
    g.floor.foes[item.ix]=[];
    g.command('use');
    assert.equal(g.fx.dig.stage,1);
  }
}
g.travel(1);
assert(!sites(g).length,'Returning to a floor cannot replenish a dug cache');
