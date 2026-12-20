'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');
const fresh=state=>new Expedition(book,state,()=>.5);
const names=['pordoom','orbo','fendur','talpor'];
const opening=fresh();
assert.equal(opening.nearby().act,'pordoom','Default entrance remains usable');
// From spawn three of the bodies are outside interaction reach. Looking
// directly at one must not awaken another in the wide interaction cone.
for(const key of names.slice(1)){
  const g=fresh(),target=g.items.find(a=>a.act===key);
  g.face(bearing(g.p,target)-g.p.yaw);
  assert(dist(g.p,target)>3.35);
  assert.equal(g.nearby(),null,'Do not substitute a closer brother for '+key);
  g.command('use');
  assert.equal(g.allies,0);
}
// A close seal or vault stays usable unless Macar aims away at a distant brother.
for(const [x,y] of [[27,64.5],[26.5,64.9]]){
  const g=fresh(),seal=g.items.find(a=>a.ix===0&&a.act==='panel');
  function checkAim(item){
    const brother=g.items.find(a=>a.act==='fendur');
    assert(g.world.free(g.p.x,g.p.y,.29));
    assert(dist(g.p,item)<.96&&dist(g.p,brother)>3.35);
    g.p.yaw=bearing(g.p,brother);
    let distant;
    assert.equal(g.nearby(body=>{distant=body;}),null);
    assert.equal(distant,brother);
    g.command('use');
    assert(!g.floor.vaults[0]);
    if(item===seal)assert(!g.floor.open[0]);
    g.p.yaw-=.2;
    assert.equal(g.nearby(),item);
    g.p.yaw=bearing(g.p,item);
    assert.equal(g.nearby(),item);
    g.command('use');
  }
  Object.assign(g.p,{x,y});
  checkAim(seal);
  assert(g.floor.open[0]);
  for(let i=0;i<20;i++)g.tick(.05);
  Object.assign(g.p,{x:26.1,y:64});
  checkAim(g.items.find(a=>a.ix===0&&a.act==='vault'));
  assert(g.floor.vaults[0]);
}
// A diagonal approach can put two brothers in the narrow aiming cone.
const pair=fresh();
for(let i=0;i<23;i++)pair.tick(1/60,{forward:1,side:1});
for(const key of ['fendur','pordoom']){
  const target=pair.items.find(a=>a.act===key);
  pair.face(bearing(pair.p,target)-pair.p.yaw);
  assert.equal(pair.nearby()?.act,key==='fendur'?undefined:key);
}
// At the same bearing, the front body obscures the one behind it.
for(const near of names)for(const far of names){
  const g=fresh(),a=g.items.find(m=>m.act===near),b=g.items.find(m=>m.act===far);
  const d=dist(a,b);
  if(!d||d>2.3)continue;
  Object.assign(g.p,{x:a.x+(a.x-b.x)/d,y:a.y+(a.y-b.y)/d});
  assert(g.world.free(g.p.x,g.p.y,.29));
  g.p.yaw=bearing(g.p,b);
  assert.equal(g.nearby()?.act,near,'front body before '+far);
  g.command('use');
  assert(g.items.some(m=>m.act===far&&m.dormant));
  assert.equal(g.allies,1);
}
function orders(keys){
  return keys.length?keys.flatMap(k=>orders(keys.filter(x=>x!==k)).map(tail=>[k,...tail])):[[]];
}
for(const order of orders(names)){
  let g=fresh();
  for(const [index,key] of order.entries()){
    const target=g.items.find(a=>a.act===key);
    for(let i=0;i<90;i++){
      g.face(bearing(g.p,target)-g.p.yaw);
      if(g.nearby()===target)break;
      g.tick(1/60,{forward:1});
    }
    assert.equal(g.nearby(),target,order.join(' '));
    const xp=g.s.xp;
    g.command('use');
    assert.equal(g.revivals[0].art,key);
    for(let i=0;i<90;i++)g.tick(1/60);
    assert.equal(g.s.xp,xp+250);
    g=fresh(JSON.parse(JSON.stringify(g.s)));
    assert.equal(g.allies,index+1);
    assert.deepEqual(g.items.filter(a=>a.dormant).map(a=>a.act).sort(),order.slice(index+1).sort());
    assert.equal(g.kinRemains.length,4);
  }
}
console.log('All 24 entrance orders passed using movement, interaction and reload.');
