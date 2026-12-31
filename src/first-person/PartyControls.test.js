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

test('Compact party stays with the first recruitment in the unpinned entrance',async()=>{
  const {game:g,elements,frame}=await boot({coarse:true});
  const compact=()=>{
    frame();frame();
    return elements.game.className.split(' ').includes('first-kin');
  };
  assert.ok(compact());
  g.s.party[1].up=true;
  assert.ok(compact());
  g.command('pin',1);
  assert.equal(compact(),false);
  g.command('pin',0);
  assert.ok(compact());
  for(const ix of [1,0]){
    const room=g.world.areas[ix];
    Object.assign(g.p,{x:room.x,y:room.y});
    g.s.ix=ix;
    assert.equal(compact(),ix===0);
  }
  g.s.party[2].up=true;
  assert.equal(compact(),false);
});
