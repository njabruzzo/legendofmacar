'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test((coarse?'Touch':'Keyboard')+' party buttons stay mounted through damage, revival and rune changes',async()=>{
    const {game,elements,frame}=await boot({coarse});
    frame();
    const party=elements.party;
    const members=game.s.party.map(()=>({
      dataset:{},bio:{},querySelector(){return this.bio;},
      getAttribute(key){return this[key];},setAttribute(key,value){this[key]=value;}
    }));
    party.querySelectorAll=()=>members;
    Object.defineProperty(party,'innerHTML',{set:()=>assert.fail('Replaced party controls')});
    const hero=game.s.party[0],kin=game.s.party[1];
    hero.hp--;game.s.focus=2;
    kin.up=true;kin.hp=0;
    frame();frame();
    assert.match(members[0]['aria-label'],/2 of 3 runes/);
    assert(members[0].bio.innerHTML.includes(hero.hp+' / '+hero.max));
    assert.match(members[1].className,/down/);
    assert.match(members[1]['aria-label'],/Dispersed/);
    kin.hp=kin.max;
    frame();frame();
    assert.doesNotMatch(members[1].className,/down/);
    assert.match(members[1]['aria-label'],/ HP/);
  });
}
