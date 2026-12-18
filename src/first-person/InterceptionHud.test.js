'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const fragile of [false,true])for(const poison of [false,true])test('Interception identifies the wounded brother or a mixed loss, poison='+poison+', fragile='+fragile,async()=>{
  const {game:g,frame,elements}=await boot();
  frame();
  const [macar,pordum]=g.s.party,hp=macar.hp;
  pordum.up=true;
  if(fragile)pordum.hp=1;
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
  const before=pordum.hp,loss=Math.min(6,before);
  frame(20);
  assert.equal(pordum.hp,before-loss);
  assert.equal(macar.hp,hp-(poison?2:0));
  const message=poison?'Includes poison · Party total −'+(loss+2):'Pordum −'+loss;
  assert(elements.notice.innerHTML.includes(message+' HP'),elements.notice.innerHTML);
  assert(g.s.log.some(line=>line.includes('→ Pordum')&&line.endsWith('−'+loss+' HP')));
});
