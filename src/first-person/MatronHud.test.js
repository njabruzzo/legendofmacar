'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('Matron lightning keeps Track and Release in the Matron layout until the target changes',async()=>{
  const {game:g,frame,elements,listeners}=await boot({coarse:true,audio:{innerWidth:480,innerHeight:280}});
  for(let n=2;n<=5;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=3;
  g.alert(3);
  const matron=g.mobs.find(m=>m.key==='drowMatron');
  Object.assign(g.p,{x:49.23131235,y:7.98903628,yaw:Math.PI/60,pitch:0});
  matron.hp=1;
  g.callGallery(matron);
  frame(70);frame(70);
  const classes=()=>elements.game.className.split(/\s+/);
  assert(classes().includes('matron'));
  assert(!classes().includes('giant'));
  assert.match(elements.focus.innerHTML,/Tap · Track/);
  assert.match(elements.hint.innerHTML,/Lightning/);
  const toggle=()=>listeners.keydown({key:'z',preventDefault(){}});
  toggle();
  assert.equal(g.locked,matron);
  assert.match(elements.focus.innerHTML,/Tap · Release/);
  assert(classes().includes('matron'));
  toggle();
  assert(!g.locked);
  // The priestess shares the Matron art, but not her combat framing.
  matron.key='drowPriestess';
  frame(70);frame(70);
  assert(!classes().includes('matron'));
  assert.match(elements.focus.innerHTML,/Tap · Track/);
});
