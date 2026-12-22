'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {fresh}=require('./Underworld.test');
global.MacarWorld=require('./Underworld');
require('./Models');
require('./Stonework');

function hall(){
  const g=fresh();
  g.floor.lever=true;
  g.travel(2);
  g.s.ix=g.goblinKing.ix;
  assert.equal(g.room.id,'king-hall');
  assert.equal(g.area.hourglasses.length,2);
  return g;
}

function face(g,site){
  Object.assign(g.p,{x:site.x,y:site.y+1.4,yaw:0,pitch:0});
  assert.ok(g.world.free(g.p.x,g.p.y,.29));
}

test('Both King Hall clues align with the rendered hourglass jambs',()=>{
  const g=hall();
  const xy=marks=>marks.map(({x,y})=>[x,y]).sort((a,b)=>a[0]-b[0]);
  assert.deepEqual(xy(g.area.hourglasses),xy(MacarStone.build(g).hourglasses));
  assert.ok(g.world.areas.every(a=>a===g.area||!a.hourglasses?.length));
});

test('The two hourglasses follow the bronze tooth from vault to Camp without changing a pin',()=>{
  const g=hall(),ix=g.s.ix;
  for(const m of g.mobs)m.hp=0;
  g.cleanup();
  const vault=g.items.find(o=>o.act==='bronze'),camp=g.items.find(o=>o.act==='noz');
  assert.equal(g.rooms[vault.ix].id,'hourglass-vault');
  assert.equal(g.rooms[camp.ix].id,'camp');
  function check(kind,destination){
    g.s.ix=ix;
    for(const mark of g.area.hourglasses){
      face(g,mark);
      g.floor.pin=0;
      g.guidance();
      const before=JSON.stringify([g.s.bag,g.s.found,g.s.flags,g.floor.looted,g.s.xp]);
      assert.equal(g.nearby()?.act,'hourglass');
      g.command('use');
      assert.equal(g.fx.stone.kind,kind);
      assert.equal(g.fx.stone.ix,destination);
      assert.equal(g.floor.pin,0);
      assert.equal(g.guide.ix,0);
      assert.equal(JSON.stringify([g.s.bag,g.s.found,g.s.flags,g.floor.looted,g.s.xp]),before);
    }
  }
  check('bronze',vault.ix);
  g.s.ix=vault.ix;
  face(g,vault);
  g.command('use');
  assert.ok(g.s.flags.bronze);
  check('noz',camp.ix);
  g.s.ix=camp.ix;
  face(g,camp);
  const gold=g.s.bag.gp;
  g.command('trade','bronze');
  assert.equal(g.s.bag.gp,gold+50);
  check('traded',null);
});

test('The hourglasses stay silent during combat and the King’s flight',()=>{
  const g=hall(),king=g.goblinKing;
  g.alert(king.ix);
  for(const flight of [false,true]){
    if(flight)g.startFlight(king,.55,6);
    for(const mark of g.area.hourglasses){
      face(g,mark);
      assert.ok(g.s.combat);
      assert.notEqual(g.nearby()?.act,'hourglass');
      g.command('use');
      assert.ok(!g.fx.stone);
      assert.equal(!!king.flee,flight);
    }
  }
});

test('A stale King Hall clear cannot expose the hourglasses over a living patrol',()=>{
  const g=hall(),ix=g.s.ix;
  g.floor.cleared.push(ix);
  g.refresh();
  assert.ok(!g.s.combat&&!g.hostile(g.room));
  assert.ok(g.floor.foes[ix].some(m=>m.hp>0));
  for(const mark of g.area.hourglasses){
    face(g,mark);
    assert.notEqual(g.nearby()?.act,'hourglass');
    g.command('use');
    assert.ok(!g.fx.stone);
  }
});
