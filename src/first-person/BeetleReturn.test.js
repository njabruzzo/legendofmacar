'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {fresh}=require('./Underworld.test');
const {Expedition,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

function verifyReturn(g,hz){
  const beetle=g.floor.foes[5][1],home=g.world.areas[5];
  assert.equal(g.s.n,6);
  assert.equal(beetle.key,'beetle');
  assert.equal(beetle.mode,'return');
  assert.equal(g.world.cell(beetle.x,beetle.y).ix,0);
  assert(g.world.free(beetle.x,beetle.y,.35));
  assert(!g.world.clear(g.p,beetle));
  const hp=beetle.hp;
  for(let frame=0;frame<45*hz;frame++){
    const prev={x:beetle.x,y:beetle.y};
    g.tick(1/hz,{});
    assert(g.world.free(beetle.x,beetle.y,.35),'Invalid collision at frame '+frame);
    assert(dist(prev,beetle)<=1.55/hz+1e-8,'Discontinuous movement at frame '+frame);
    assert(!g.s.combat,'Pursuit restarted at frame '+frame);
    assert.equal(beetle.hp,hp);
  }
  assert.equal(beetle.mode,'idle','Stranded beetle at '+beetle.x+','+beetle.y);
  assert.equal(g.world.cell(beetle.x,beetle.y),home);
  assert(Math.hypot(beetle.x-beetle.sx,beetle.y-beetle.sy)<2);
}

for(const hz of [30,60,120]){
  test('Reloaded patrol clears the north corner in Burning Halls, '+hz+' Hz',()=>{
    const game=fresh();
    for(let n=2;n<=6;n++){game.floor.lever=true;game.travel(n);}
    const saved=JSON.parse(JSON.stringify(game.s));
    // Keep the player off the return route. Restore the beetle at the north wall beside the barrels.
    const refuge=game.world.areas[10];
    saved.ix=refuge.ix;
    saved.floors[6].visited.push(12,5,refuge.ix);
    Object.assign(saved.eye,{x:refuge.x,y:refuge.y});
    Object.assign(saved.floors[6].foes[5][1],{mode:'return',crossedHall:false,
      x:hz===60?19.462:21.379,y:42.506,yaw:-.6});
    const g=new Expedition(book,saved,()=>.5);
    assert.equal(g.s.ix,refuge.ix);
    verifyReturn(g,hz);
  });
}
