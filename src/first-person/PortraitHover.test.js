'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('A stationary pointer follows portrait changes without reopening dismissed hints',async()=>{
  const {game:g,frame,listeners,elements}=await boot({audio:{innerWidth:900}});
  const members=g.s.party.map(()=>({
    dataset:{},getAttribute(){return this.label;},setAttribute(_,value){this.label=value;},
    querySelector(){return {};},getBoundingClientRect(){return {left:150,width:60,top:200};}
  }));
  elements.party.querySelectorAll=()=>members;
  g.s.party[1].up=g.s.party[2].up=true;
  g.chooseScout(1);
  frame(80);
  const hover=i=>listeners.pointerover({pointerType:'mouse',target:{closest:()=>members[i]}});
  hover(1);
  assert.match(elements.tip.textContent,/Current guide/);
  g.chooseScout(2);frame(80);
  assert.doesNotMatch(elements.tip.textContent,/Current guide/);
  assert.match(elements.tip.textContent,/Pordum/);
  g.s.party[1].hp=0;frame(80);
  assert.match(elements.tip.textContent,/Dispersed/);
  listeners.pointerout({});
  g.s.party[1].hp=1;frame(80);
  assert.equal(elements.tip.hidden,true);
});
