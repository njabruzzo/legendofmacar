'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
const {Expedition,bearing,dist}=require('./Underworld');
const book=require('../campaign/maps/campaign-levels.json');

test('Xorn West · looking inside a searched barrel keeps the rear plate armed',()=>{
  const g=new Expedition(book,null,()=>.5);
  for(let n=2;n<=7;n++){g.floor.lever=true;g.travel(n);}
  const ix=g.s.ix=4;
  g.passUnseen(ix);
  g.refresh();
  const cask=g.area.props.find(o=>o.name==='Barrel'&&o.h<1);
  const plate=g.area.trap;
  Object.assign(g.p,{x:.86,y:28.065,pitch:-.2516});
  g.p.yaw=bearing(g.p,cask);
  assert(g.world.free(g.p.x,g.p.y,.33)&&g.canReachProp(cask));
  assert(dist(g.p,plate)>.68&&dist(g.p,plate)<.96);
  assert.equal(g.nearby()?.act,'barrel');
  g.command('use');
  assert(g.floor.searched.includes(ix));
  const restored=new Expedition(book,JSON.parse(JSON.stringify(g.s)),()=>0);
  for(const game of [g,restored]){
    for(let i=0;i<120;i++)game.tick(1/60,{});
    const before=structuredClone([game.s.party,game.s.xp,game.s.bag]);
    game.command('use');
    assert(!game.floor.traps[ix],'Use into the open cask rolled Disarm');
    assert.deepEqual([game.s.party,game.s.xp,game.s.bag],before);
    assert.equal(game.nearby(),null);
    assert.match(game.message,/Supplies already searched/);
    for(const pitch of [-.2516,-.24,-.23]){
      game.p.pitch=pitch;
      assert.equal(game.nearby(),null,'Interior at '+pitch);
    }
    for(const pitch of [-.253,-.229]){
      game.p.pitch=pitch;
      assert.equal(game.nearby()?.act,'trap','Rim at '+pitch);
    }
    game.p.pitch=-.45;
    assert.equal(game.nearby()?.act,'trap','Stave aim keeps the proximity shortcut');
    if(game===g)game.p.pitch=0;
    else game.p.yaw=bearing(game.p,plate);
    assert.equal(game.nearby()?.act,'trap');
    game.command('use');
    assert(game.floor.traps[ix]);
  }
});
