'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
require('./Adventure.test');
globalThis.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');
const book=require('../campaign/maps/campaign-levels.json');
const fresh=(roll,state)=>new MacarWorld.Expedition(book,state,()=>roll);

function faceTools(g,a){
  g.s.ix=a.ix;
  if(g.hostile(g.room))g.floor.cleared.push(a.ix);
  Object.assign(g.p,{x:a.tools.x-1.5,y:a.tools.y,yaw:Math.PI/2});
  assert.ok(g.world.free(g.p.x,g.p.y));
}

test('All ten floors draw exactly the tool bundles that can be searched',()=>{
  const g=fresh(.5);
  for(let n=1;n<=10;n++){
    if(n>1){g.floor.lever=true;g.travel(n);}
    assert.equal(g.s.n,n);
    const piles=MacarStone.build(g).dressing.filter(p=>p.art==='rubble');
    const rooms=g.world.areas.filter(a=>a.anchor.d==null&&!a.props.some(p=>p.name==='Barrel'));
    assert.ok(rooms.length);
    assert.equal(piles.length,rooms.length);
    for(const a of g.world.areas){
      assert.equal(!!a.tools,rooms.includes(a));
      if(!a.tools)continue;
      const {x,y,ix}=a.tools;
      assert.deepEqual([x,y,ix],[a.x+a.size-.68,a.y-2.36,a.ix]);
      assert.ok(piles.some(p=>p.ix===ix&&p.x===x&&p.y===y&&p.z===a.z));
      faceTools(g,a);
      assert.equal(g.nearby()?.act,'tools',n+' · '+g.room.name);
      assert.equal(g.nearby().label,'Search tools');
      g.command('use');
      assert.ok(g.floor.searched.includes(ix));
      assert.notEqual(g.nearby()?.act,'tools');
    }
  }
});

test('Tool bundles and room search share one roll, including after reload',()=>{
  for(const roll of [.05,.9]){
    const g=fresh(roll);
    faceTools(g,g.world.areas.find(a=>a.tools));
    const copy=()=>fresh(roll,JSON.parse(JSON.stringify(g.s)));
    const other=copy();
    g.s.combat={round:1};
    assert.notEqual(g.nearby()?.act,'tools');
    g.command('use');
    assert.deepEqual(g.floor.searched,[]);
    g.s.combat=null;
    g.command('use');
    other.command('search');
    assert.equal(g.fx.die,roll===.05?2:19);
    assert.equal(g.fx.die,other.fx.die);
    assert.deepEqual(g.s.bag,other.s.bag);
    const bag={...g.s.bag};
    for(const game of [g,other,copy()]){
      assert.notEqual(game.nearby()?.act,'tools');
      for(const cmd of ['use','search']){
        game.command(cmd);
        assert.equal(game.fx.die,undefined);
        assert.deepEqual(game.s.bag,bag);
      }
    }
  }
});
