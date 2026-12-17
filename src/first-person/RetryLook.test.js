'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const locked of [true,false])for(const cmd of ['retry','restore']){
  test(cmd+' after defeat preserves mouse look preference '+locked,async()=>{
    const data=new Map();
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const h=await boot({localStorage});
    const {document,elements,listeners,frame}=h;
    data.set('legendofmacar.underworld.book1.v2.checkpoint',JSON.stringify(h.game.s));
    let requests=0;
    elements.game.requestPointerLock=()=>{requests++;};
    document.exitPointerLock=()=>{document.pointerLockElement=null;};
    if(locked)document.pointerLockElement=elements.game;
    frame();
    h.game.s.party[0].hp=1;
    h.game.timers.poison=.01;
    frame();
    assert(h.game.s.dead&&elements.modal.open);
    assert.equal(requests,0);
    listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    assert(!h.game.s.dead&&!elements.modal.open);
    assert.equal(requests,locked?1:0);
  });
}
