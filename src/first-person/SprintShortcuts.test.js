'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

function press(listeners,key,code,extra={}){
  let prevented=false;
  listeners.keydown({key,code,shiftKey:true,preventDefault(){prevented=true;},...extra});
  return prevented;
}

test('Drink works while sprinting and a held key never drains another potion',async()=>{
  const {game,listeners,frame}=await bootPlay();
  const player=game.s.party[0],bag=game.s.bag;
  player.hp=1;
  const before=bag.potion;
  frame();
  press(listeners,'Shift','ShiftLeft');
  press(listeners,'W','KeyW');
  frame();
  assert.ok(game.running);
  assert.equal(press(listeners,'$','Digit4',{ctrlKey:true}),false);
  assert.equal(bag.potion,before);
  assert.ok(press(listeners,'$','Digit4'));
  assert.equal(bag.potion,before-1);
  assert.ok(player.hp>1);
  frame();assert.ok(game.running,'Drinking keeps sprint held');
  game.timers.brew=0;player.hp=1;
  press(listeners,'4','Digit4',{shiftKey:false,repeat:true});
  assert.equal(bag.potion,before-1);
});

test('Shifted number keys can open the spell picker and select an ability',async()=>{
  const {game,elements,listeners,frame}=await bootPlay();
  const calls=[];
  game.command=(...args)=>calls.push(args);
  for(const p of game.s.party){p.up=true;p.hp=p.max;}
  game.s.focus=3;
  frame();
  press(listeners,'Shift','ShiftRight');press(listeners,'W','KeyW');
  for(const [i,symbol] of [...'!@#$%'].entries()){
    press(listeners,'#','Digit3');
    assert.ok(elements.modal.open);
    press(listeners,'#','Digit3',{repeat:true});
    assert.equal(calls.length,i,'A repeated opener cannot cast');
    press(listeners,symbol,'Digit'+(i+1));
    assert.equal(elements.modal.open,false);
    assert.deepEqual(calls.at(-1),['power',i]);
  }
  press(listeners,'W','KeyW',{repeat:true});
  press(listeners,'Shift','ShiftRight',{repeat:true});
  frame();frame();
  assert.equal(game.running,false,'Repeats cannot rearm movement after pause');
});

test('Shifted digits cannot commit the journal ring decision',async()=>{
  const {game,elements,listeners}=await bootPlay();
  Object.defineProperty(game,'canChooseRing',{value:true});
  const choices=[];
  game.chooseRing=which=>{choices.push(which);return false;};
  press(listeners,'J','KeyJ');
  assert.equal(elements.modal.className,'journal');
  press(listeners,'!','Digit1');press(listeners,'@','Digit2');
  assert.deepEqual(choices,[]);
  press(listeners,'1','Digit1',{shiftKey:false});
  assert.deepEqual(choices,['kin']);
});
