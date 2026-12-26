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

test('a delayed rune leaves spell direction, lightning and Track available together',async()=>{
  const {game:g,frame,elements}=await boot({coarse:true,audio:{innerWidth:479,innerHeight:280}});
  g.rng=()=>.5;
  for(let n=2;n<=5;n++){g.floor.lever=true;g.travel(n);}
  g.xp(g.data.pacing.cumulativeXp-g.s.xp);
  for(let i=0;i<3;i++)g.command('train','lore');
  const m=g.mobs.find(o=>o.key==='drowMatron');
  g.s.ix=m.ix;
  g.alert(m.ix);
  Object.assign(g.p,{x:g.area.x,y:g.area.y+7.8});
  g.face(Math.atan2(m.x-g.p.x,g.p.y-m.y)-g.p.yaw);
  for(let i=0;i<90;i++)g.tick(.02,{sneak:true});
  g.command('power',0);
  frame(50);frame(50);
  assert.match(elements.focus.innerHTML,/Tap · Track/);
  assert.match(elements.focus.innerHTML,/class="warn arcane"/);
  assert.match(elements.focus.innerHTML,/Venom spell/);
  assert.match(elements.hint.innerHTML,/Lightning/);
});
