'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const poison of [false,true])test('Interception identifies the wounded brother or a mixed loss, poison='+poison,async()=>{
  const {game:g,frame,elements}=await boot();
  frame();
  const [macar,pordum]=g.s.party,hp=macar.hp;
  pordum.up=true;
  g.s.scout=1;
  g.rally();
  g.mobs=[];
  g.spawn(0,['spider'],false);
  g.s.combat={round:0};
  Object.assign(g.mobs[0],{x:g.p.x,y:g.p.y-1.4,mode:'chase',wind:.005,duration:.52,
    attack:'Pounce',aim:Math.PI,yaw:Math.PI,cd:1});
  g.rng=()=>.1;
  g.roll=sides=>sides===20?20:1;
  g.dice=()=>6;
  if(poison)g.timers.poison=.01;
  const before=pordum.hp;
  frame(20);
  assert.equal(pordum.hp,before-6);
  assert.equal(macar.hp,hp-(poison?2:0));
  assert.match(elements.notice.innerHTML,poison?/Includes poison · Party total −8 HP/:/Pordum −6 HP/);
});
