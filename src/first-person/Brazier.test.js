'use strict';
const assert=require('node:assert/strict');
require('./Adventure.test');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
const game=new MacarWorld.Expedition(require('../campaign/maps/campaign-levels.json'),null,()=>.7);
const view=require('node:fs').readFileSync(require.resolve('./View'),'utf8');
const start=view.indexOf('const flameScale=');
assert.ok(start>=0);
const draw=new Function('lights','visible','card','g','t','chase',view.slice(start,view.indexOf('const room=g.area;',start)));
function render(lights,spentBraziers){
  const cards=[];
  draw(lights,()=>true,(...args)=>cards.push(args),{floor:{spentBraziers},s:{focus:3}},0,null);
  return cards;
}
let warm=0,cold=0;
for(let n=1;n<=10;n++){
  if(n>1){game.floor.lever=true;game.travel(n);}
  const mesh=MacarStone.build(game);
  const markers=cards=>cards.filter(([key])=>key==='focusRune').map(([,light])=>light);
  const bowls=mesh.lights.filter(light=>light.brazier);
  const fresh=render(mesh.lights);
  assert.deepEqual(markers(fresh),bowls,'Only brazier flames carry a rune, even at full focus');
  assert.equal(fresh.length,mesh.lights.length*2+bowls.length*2,'One rune and one glow per charged bowl');
  for(const room of game.world.areas.filter(a=>a.props.some(p=>p.brazier))){
    const pair=bowls.filter(light=>light.ix===room.ix);
    assert.equal(pair.length,2);
    const spent=render(mesh.lights,{[room.ix]:true});
    assert.deepEqual(markers(spent),bowls.filter(light=>light.ix!==room.ix),'Charges are shared only within the room');
    for(const light of pair){
      const on=cards=>cards.filter(([,source])=>source===light);
      assert.deepEqual(on(spent),on(fresh).slice(0,2),'Identical fire and glow remain after use');
    }
    assert.deepEqual(markers(render(mesh.lights,{[room.ix]:'false'})),bowls,'Ignore damaged flags');
  }
  for(const a of game.world.areas)for(const b of a.props)if(b.brazier){
    const near=(x,y)=>Math.abs(x-y)<.00002;
    const data=key=>mesh.batches.find(o=>o.ix===a.ix&&o.other==null&&o.key===key).data;
    const gold=data('gold'),iron=data('iron');
    let lip=0,bed=0;
    for(let i=0;i<gold.length;i+=8){
      const x=Math.abs(gold[i]-b.x),y=Math.abs(gold[i+1]-b.y);
      if(x>.501||y>.501||gold[i+2]-a.z<1)continue;
      assert(gold[i+2]-a.z>1.18,'Only a thin inlay sits above the iron bowl');
      if(near(Math.min(x,y),0)&&Math.max(x,y)<.48)lip++;
    }
    assert(lip>=4,'The flared tips have recessed edges');
    for(let i=0;i<iron.length;i+=8){
      if(!near(iron[i],b.x)||!near(iron[i+1],b.y)||!near(iron[i+2]-a.z,1.18))continue;
      const ice=a.scene==='throne';
      assert(ice?iron[i+7]>iron[i+5]:iron[i+5]>iron[i+7],'Ember bed follows flame temperature');
      bed++;
    }
    assert(bed>=4,'The lip surrounds a recessed bed');
    if(a.scene==='throne')cold++;else warm++;
  }
}
assert(warm&&cold);
console.log('Brazier flares, thin trim and ember beds passed:',warm,'warm,',cold,'cold.');
