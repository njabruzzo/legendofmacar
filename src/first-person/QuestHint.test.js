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
