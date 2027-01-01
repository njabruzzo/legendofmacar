'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
require('./Figures');
const {Expedition}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

for(const field of ['hitSide','moveForward','moveSide','fallenAt','risingAt','flash','phase']){
  test('First orc render recovers damaged '+field+' on a fighter and remains',()=>{
    const game=new Expedition(book,null,()=>.5);
    game.spawn(0,['orc'],false);
    const [orc]=game.floor.foes[0];
    const bad={toString:null};
    Object.assign(orc,{walking:true,travelled:2.25,moveSide:.6,moveForward:.8,[field]:bad});
    game.floor.remains.push({...orc});
    const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
    const [live]=g.floor.foes[0],body=g.corpses.at(-1);
    for(const actor of [live,body])for(const quiet of [false,true]){
      const [mesh]=globalThis.MacarFigures.draw(actor,0,g.time,quiet,0);
      assert.ok(mesh.data.every(Number.isFinite));
      assert.equal(mesh.settled,actor===body);
    }
    assert.equal(live.travelled,2.25);
    if(field!=='moveSide')assert.equal(live.moveSide,.6);
    assert.deepEqual(g.floor.remains.at(-1)[field],bad);
  });
}

test('Settled remains use a trimmed model key without changing saved records',()=>{
  const game=new Expedition(book,null,()=>.5);
  const pose={key:'orc',x:game.p.x,y:game.p.y,size:1.7};
  game.floor.remains=[{...pose,art:' orc '},{...pose,art:'   '}];
  const g=new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5);
  assert.deepEqual(g.floor.remains,game.floor.remains);
  assert.equal(g.corpses.length,1);
  const [body]=g.corpses;
  assert.equal(body.art,'orc');
  const [mesh]=globalThis.MacarFigures.draw(body,0,g.time,false,0);
  assert(mesh.settled&&mesh.data.every(Number.isFinite));
});

for(const side of [-1,1])for(const forward of [-.8,.8]){
  test('Reload restores the first stride pose, forward='+forward+', side='+side,()=>{
    const game=new Expedition(book,null,()=>.5);
    game.spawn(0,['orc'],false);
    const [orc]=game.floor.foes[0];
    const stride={moveSide:side*.6,moveForward:forward,travelled:2.25,phase:.4,backstepDistance:1.5};
    Object.assign(orc,{walking:true},stride);
    const load=()=>new Expedition(book,JSON.parse(JSON.stringify(game.s)),()=>.5).floor.foes[0][0];
    const pose=m=>globalThis.MacarFigures.draw(m,0,0,false,0)[0].data.slice();
    const expected=pose(load());
    for(const [key,value] of Object.entries(stride))orc[key]=' '+value+' ';
    const restored=load();
    for(const [key,value] of Object.entries(stride))assert.equal(restored[key],value,key);
    assert.deepEqual(pose(restored),expected);
  });
}
