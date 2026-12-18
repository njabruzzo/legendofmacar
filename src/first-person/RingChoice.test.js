'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const choice of [['kin'],['macar'],{toString:null},'kin','macar']){
  test('The ring choice matches its armor bonus for '+JSON.stringify(choice),async()=>{
    const {game}=await boot();
    game.s.party[1].up=true;
    const armor=[game.ac(0),game.ac(1)];
    game.s.flags.ring=choice;
    const raw=JSON.stringify(game.s);
    const {game:g}=await boot({localStorage:{getItem:k=>k===id?raw:null,setItem(){}}});
    if(typeof choice!=='string'){
      assert.equal(g.ring,null);
      assert(g.canChooseRing);
      assert(!g.chooseRing(choice));
      assert(g.chooseRing('kin'));
    }
    const kin=choice!=='macar';
    assert(g.ring);
    assert(!g.canChooseRing);
    assert.equal(g.ac(0),armor[0]+(kin?0:1));
    assert.equal(g.ac(1),armor[1]+(kin?2:0));
    assert.equal(g.campStory,g.ring.camp);
  });
}
