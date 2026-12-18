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
