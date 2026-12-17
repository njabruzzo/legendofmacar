'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('Dismissing pause cannot restart the simulation while the WebGL scene is unavailable',async()=>{
  const {game,elements,frame,listeners}=await boot();
  const {scene,modal}=elements;
  const event={preventDefault(){}};
  frame();frame();
  const before=game.time;
  scene.events.webglcontextlost(event);
  assert.ok(modal.open);
  listeners.resize();
  modal.events.cancel(event);
  frame();frame();
  assert.equal(game.time,before);
  assert.ok(modal.open);
  scene.events.webglcontextrestored();
  assert.ok(modal.open);
  modal.events.cancel(event);
  frame();frame();
  assert.ok(game.time>before);
});
