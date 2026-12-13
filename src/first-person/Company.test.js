'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
require('./Figures');
const {Expedition,bearing,dist}=require('./Underworld');
const {kin}=globalThis.Chambers;
const book=require('../campaign/maps/campaign-levels.json');
function check(g){
  const names=g.s.party.flatMap((p,i)=>i&&p.up&&p.hp>0?[kin[i].key]:[]);
  assert.deepEqual(g.company.map(a=>a.art).sort(),names.sort(),'One actor per living recruit');
  for(const a of g.company){
    assert(g.world.free(a.x,a.y,.28),'inside masonry '+a.art);
    assert(Number.isFinite(a.yaw));
  }
}
function gathered(g){
  check(g);
  for(const [i,a] of g.company.entries()){
    assert(g.world.clear(g.p,a)&&dist(g.p,a)>1.1);
    for(const b of g.company.slice(i+1))assert(dist(a,b)>=1.1);
    assert(globalThis.MacarFigures.draw(a,0,g.time,false,a.yaw)[0].data.length>24);
  }
}
// Exercise the actual interaction and removal of each unawakened spirit.
for(const order of [[1,4,2,3],[3,2,4,1]]){
  let g=new Expedition(book);
  for(const ix of order){
    const item=g.items.find(o=>o.ix===ix&&o.spirit);
    const area=g.world.areas[ix];
    g.s.ix=ix;
    const dir=bearing(item,area);
    Object.assign(g.p,{x:item.x+1.55*Math.sin(dir),y:item.y-1.55*Math.cos(dir)});
    g.p.yaw=bearing(g.p,item);
    assert(g.world.free(g.p.x,g.p.y));
    assert.equal(g.nearby().act,item.act);
    g.command('use');
    assert(g.fx.speech);
    assert(!g.items.some(o=>o.spirit&&o.ix===ix));
    gathered(g);
    for(let i=0;i<90;i++)g.tick(1/60);
    check(g);
  }
  assert.equal(g.company.length,4);
  g=new Expedition(book,JSON.parse(JSON.stringify(g.s)));
  check(g);
  for(let i=1;i<=4;i++){
    g.command('scout',i);check(g);
    assert.equal(g.scout.art,kin[i].key);
  }
  g.s.combat={round:0};g.scoutStep(.02);check(g);
  g.s.combat=null;g.tick(.02,{sneak:true});check(g);
  g.s.party[2].hp=0;g.tick(.02);check(g);
  g.s.party[2].hp=15;g.tick(.02);check(g);
  g.command('scout',0);assert.equal(g.company.length,0);
  g.command('rally');gathered(g);
  assert.equal(g.company.length,4);
  for(const a of g.world.areas){
    g.s.ix=a.ix;g.p.x=a.x;g.p.y=a.y;
    for(let i=0;i<8;i++){
      g.p.yaw=i*Math.PI/4;
      g.command('rally');gathered(g);
    }
  }
}
console.log('All four spirits accompany Macar across recruitment orders, saves, guide changes and rally positions.');
