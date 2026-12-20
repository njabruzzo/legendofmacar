'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

test('The opening hint yields to the ruby lever and lift for a solo player',async()=>{
  const {game:g,elements,frame}=await bootPlay();
  assert.equal(g.allies,0);
  assert.match(elements.quest.innerHTML,/Pordum/);
  g.floor.guard=true;
  g.refresh();frame(100);
  assert.equal(g.guide.goal.act,'lever');
  assert.match(elements.quest.innerHTML,/Throw the lift lever/);
  g.floor.lever=true;
  g.refresh();frame(100);
  assert.equal(g.guide.goal.act,'lift');
  assert.match(elements.quest.innerHTML,/Descend to floor 2/);
});

test('An open stair stays an option while the compass points to the ruby lever',async()=>{
  const {game:g,elements,frame}=await bootPlay();
  g.floor.guard=g.floor.lever=true;
  g.command('travel',2);
  function clear(){
    for(const m of g.mobs)m.hp=0;
    g.cleanup();
    frame(100);
  }
  clear();
  assert.equal(g.guide.goal.act,'stair');
  assert.match(elements.quest.innerHTML,/Descend to floor 3/);

  const door=g.items.find(o=>o.act==='door');
  g.s.ix=door.ix;
  const yaw=Math.atan2(door.x-g.area.x,g.area.y-door.y);
  Object.assign(g.p,{x:door.x-1.2*Math.sin(yaw),y:door.y+1.2*Math.cos(yaw),yaw});
  assert.equal(g.nearby(),door);
  g.command('use');
  clear();
  assert.ok(g.stair);
  assert.equal(g.guide.goal.act,'lever');
  assert.match(elements.quest.innerHTML,/Throw the lift lever or take the stairs/);

  g.command('use');
  frame(100);
  assert.equal(g.guide.goal.act,'lift');
  assert.match(elements.quest.innerHTML,/Descend to floor 3/);
});
