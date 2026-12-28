'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const padded of [false,true])for(const choice of [0,1,2,3,4])test('Resume text guide selection '+choice+' across two saves, padded='+padded,async()=>{
  const {game}=await boot();
  for(const member of game.s.party)member.up=true;
  game.s.scout=padded?'\t '+choice+' \n':String(choice);
  const data=new Map([[id,JSON.stringify(game.s)]]);
  const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  for(let i=0;i<2;i++){
    const {game:g,listeners}=await boot({localStorage});
    assert.equal(g.s.scout,choice);
    assert.equal(g.company.length,choice?4:0);
    assert.equal(g.scout?.art,[undefined,'pordoom','fendur','orbo','talpor'][choice]);
    listeners.pagehide({});
    assert.equal(JSON.parse(data.get(id)).scout,choice);
  }
});

for(const choice of ['0',' 0 '])test('Text solo choice keeps the party out of a saved fight, padded='+(choice.length>1),async()=>{
  const {game}=await boot();
  for(const member of game.s.party)member.up=true;
  game.s.scout=choice;
  game.s.combat={round:1};
  const raw=JSON.stringify(game.s);
  const {game:g}=await boot({localStorage:{getItem:k=>k===id?raw:null,setItem(){}}});
  assert.equal(g.company.length,0);
  assert.equal(g.s.scout,0);
  g.chooseScout();
  assert.equal(g.s.scout,1);
  assert.equal(g.company.length,4);
});

test('Pause remains accessible with an invalid guide in a combat save',async()=>{
  const {game}=await boot();
  game.s.combat={round:1};
  for(const recruited of [false,true]){
    game.s.party[1].up=recruited;
    for(const bad of [99,-1,2,1.5,'broken',' ','00','0.0','1 2',{},[1]]){
      game.s.scout=bad;
      const data=new Map([[id,JSON.stringify(game.s)]]);
      const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
      const h=await boot({localStorage});
      h.listeners.keydown({key:'Escape',preventDefault(){}});
      assert(h.elements.modal.open);
      assert.equal(h.game.s.scout,recruited?1:null);
      h.listeners.pagehide({});
      assert.equal(JSON.parse(data.get(id)).scout,recruited?1:null);
    }
  }
});
