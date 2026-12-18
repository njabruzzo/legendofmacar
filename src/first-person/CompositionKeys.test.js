'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const signal of [{isComposing:true},{keyCode:229}]){
  test('Input method candidate keys stay outside game controls with '+Object.keys(signal)[0],async()=>{
    const {game,listeners,frame,elements}=await boot();
    const press=(key,code,extra={})=>{
      let captured=false;
      listeners.keydown({key,code,...extra,preventDefault(){captured=true;}});
      return captured;
    };
    game.s.party[0].hp=1;
    const potions=game.s.bag.potion;
    frame();
    press('Process','Digit4',signal);
    assert.equal(game.s.bag.potion,potions,'Candidate selection spent a potion');
    assert.equal(press('Escape','Escape',signal),false);
    assert(!elements.modal.open);
    assert.equal(press('w','KeyW',signal),false);
    const start=game.p.y;
    frame();
    assert.equal(game.p.y,start);
    press('w','KeyW');
    frame();
    assert.notEqual(game.p.y,start);
    listeners.keyup({key:'Process',code:'KeyW',...signal});
    const stopped=game.p.y;
    frame();
    assert.equal(game.p.y,stopped,'Composition must not swallow movement releases');
    press('4','Digit4');
    assert.equal(game.s.bag.potion,potions-1);
  });
}
