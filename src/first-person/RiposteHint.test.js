'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');
const {timing}=require('./Maul');

test('The double damage prompt expires when a fresh swing cannot land in time',async()=>{
  const {game:g,frame,elements}=await bootPlay();
  g.mobs=[];g.spawn(0,['orc'],false);
  const foe=g.mobs[0];
  Object.assign(foe,{x:g.p.x,y:g.p.y-2,yaw:Math.PI,mode:'chase',stagger:.7});
  const hint=()=>{frame(70);return elements.focus.innerHTML;};
  assert.match(hint(),/Riposte/);
  foe.stagger=timing.contact+.09;
  assert.match(hint(),/Riposte/);
  frame(30);
  assert.doesNotMatch(elements.focus.innerHTML,/Riposte/,'Clear the stale cue between HUD updates');
  foe.stagger=timing.contact;
  assert.doesNotMatch(hint(),/Riposte/);
  foe.stagger=.8;
  g.p.stamina=2;
  assert.doesNotMatch(hint(),/Riposte/);
  g.p.stamina=90;
  assert.match(hint(),/Riposte/);
  g.command('attack');
  assert.doesNotMatch(hint(),/Riposte/,'Do not offer another strike during windup');
});
