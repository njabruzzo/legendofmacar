'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Guide diamond follows a switch, solo travel and a dispersed leader, touch='+coarse,async()=>{
    const {game:g,elements,frame,listeners}=await boot({coarse});
    const marker=()=>elements.party.innerHTML.match(/<button [^>]*class="[^"]*route-leader[^"]*"[^>]*>/g)||[];
    assert.equal(marker().length,0);
    g.s.party[1].up=g.s.party[2].up=true;
    g.chooseScout(1);frame();frame(80);
    const check=(index,label)=>{
      assert.equal(marker().length,1);
      assert.ok(marker()[0].includes('data-arg="'+index+'"'));
      assert.ok(marker()[0].includes(label));
    };
    const cycle=()=>coarse?listeners.click({target:{closest:()=>({dataset:{cmd:'scout'}})},detail:1}):
      listeners.keydown({key:'g',preventDefault(){}});
    check(1,'Current guide');
    cycle();check(2,'Current guide');
    cycle();check(0,'Walking alone');
    cycle();check(1,'Current guide');
    g.s.party[1].hp=0;frame(80);
    check(2,'Current guide');
    g.s.party[2].hp=0;frame(80);
    assert.equal(marker().length,0);
  });
}
