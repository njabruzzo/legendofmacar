'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [true,false])test('Cutoff arrow points to the passage and clears on a kill, coarse='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  g.floor.lever=true;
  g.command('travel',2);
  const king=g.goblinKing;
  g.s.ix=king.ix;
  const hall=g.area;
  Object.assign(g.p,{x:hall.x,y:hall.y+3,yaw:0});
  g.alert(king.ix);
  king.hp=1;
  g.rng=()=>.8;
  g.checkKingMorale(king);
  const hint=()=>{frame(70);return elements.hint.innerHTML;};
  assert.match(hint(),/↑ Cut him off/);
  g.face(Math.PI/2);
  assert.match(hint(),/← Cut him off/);
  Object.assign(g.p,{x:king.flee.x,y:king.flee.y+.5});
  assert.match(hint(),/Hold the north passage/);
  king.hp=0;
  g.cleanup();
  assert.doesNotMatch(hint(),/north passage/);
});

test('Hourglass jambs frame the actual escape lane and leave it passable',()=>{
  const g=require('./Underworld.test').fresh();
  global.MacarWorld=require('./Underworld');
  require('./Models');
  require('./Stonework');
  assert.equal(MacarStone.build(g).hourglasses.length,0);
  g.floor.lever=true;
  g.command('travel',2);
  const king=g.goblinKing;
  g.s.ix=king.ix;
  g.alert(king.ix);
  king.hp=1;
  g.rng=()=>.8;
  g.checkKingMorale(king);
  const marks=MacarStone.build(g).hourglasses;
  assert.equal(marks.length,2);
  const hall=g.area,exit=king.flee;
  assert.equal(g.rooms[hall.exits[0]].id,'hourglass-vault');
  assert(marks[0].x<exit.x&&marks[1].x>exit.x);
  for(const mark of marks){
    assert(mark.y<hall.y&&mark.y>exit.y);
    assert(mark.z>hall.z+1&&mark.z<hall.z+3);
    assert(g.world.free(exit.x,mark.y,.35));
  }
});

for(const side of [-1,1])for(const coarse of [false,true]){
  test('Cutoff clears the side passage before turning north, side='+side+', touch='+coarse,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.floor.lever=true;
    g.command('travel',2);
    const king=g.goblinKing;
    g.s.ix=king.ix;
    const hall=g.area;
    Object.assign(g.p,{x:hall.x+side*7.3,y:hall.y,yaw:0});
    g.alert(king.ix);
    king.hp=1;
    g.rng=()=>.8;
    g.checkKingMorale(king);
    assert(!g.world.clear(g.p,king.flee,.29)&&g.world.clear(g.p,hall,.29));
    frame(70);
    assert(elements.hint.innerHTML.includes((side===1?'←':'→')+' Cut him off'));
    g.p.x=hall.x+side*3.5;
    assert(g.world.clear(g.p,king.flee,.29));
    frame(16);
    assert(elements.hint.innerHTML.includes((side===1?'↖':'↗')+' Cut him off'));
  });
}

for(const coarse of [false,true])test('Cutoff arrow holds across small aim corrections, touch='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  g.floor.lever=true;
  g.command('travel',2);
  const king=g.goblinKing;
  g.s.ix=king.ix;
  Object.assign(g.p,{x:g.area.x,y:g.area.y+3,yaw:0});
  g.alert(king.ix);
  king.hp=1;
  g.rng=()=>.8;
  g.checkKingMorale(king);
  frame(70);
  for(const degrees of [21,24,22,25,31,19,14]){
    g.p.yaw=degrees*Math.PI/180;
    frame(8);
    const left=degrees===31||degrees===19;
    assert(elements.hint.innerHTML.includes((left?'↖':'↑')+' Cut him off'));
  }
});

for(const coarse of [false,true])test('Cutoff responds to a blocking escort, touch='+coarse,async()=>{
  const {game:g,elements,frame}=await boot({coarse});
  g.floor.lever=true;
  g.command('travel',2);
  const king=g.goblinKing;
  g.s.ix=king.ix;
  Object.assign(g.p,{x:42.6,y:16,yaw:0});
  g.alert(king.ix);
  king.hp=1;
  g.rng=()=>.8;
  g.checkKingMorale(king);
  const guard=g.floor.foes[king.ix].find(m=>m.key==='goblinBoss');
  Object.assign(guard,{x:43.23,y:16,cd:1,recovery:.5});
  frame(70);
  assert.match(elements.hint.innerHTML,/→ Dodge past the guard/);
  g.p.stamina=0;
  frame(16);
  assert.match(elements.hint.innerHTML,/Sidestep/);
  g.p.stamina=50;
  guard.x=41.97;
  frame(16);
  assert.match(elements.hint.innerHTML,/→ Cut him off/);
});
