// Drive Play's actual keyboard listeners through the Rune abilities dialog.
'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

test('Rune shortcuts respect the picker, enabled abilities and key repeats',async()=>{
  const {game,elements,listeners}=await bootPlay();
  const commands=[];
  game.command=(...args)=>commands.push(args);
  const press=(key,extra={})=>listeners.keydown({key,code:key==='r'?'KeyR':'Digit'+key,preventDefault(){},...extra});
  const modal=elements.modal;
  game.s.party.forEach(p=>{p.up=true;p.hp=p.max;});
  game.s.focus=3;
  press('3');
  assert.ok(modal.open);
  press('3',{repeat:true});
  assert.ok(modal.open);
  assert.deepEqual(commands,[]);
  press('3');
  assert.deepEqual(commands,[['power',2]],'3 selects Fendur’s Deadeye, even when 3 opened the dialog');
  assert.equal(modal.open,false);
  press('r');
  assert.match(modal.innerHTML,/<kbd>3<\/kbd>.*Fendur · Deadeye/);
  press('r');
  assert.equal(modal.open,false);
  assert.equal(commands.length,1);
  for(const digit of ['1','2','4','5']){
    press('r');press(digit);
    assert.deepEqual(commands.at(-1),['power',Number(digit)-1]);
    assert.equal(modal.open,false);
  }
  game.s.party[2].up=false;
  game.s.party[1].hp=0;
  press('r');press('3');press('2');
  assert.ok(modal.open,'hidden and disabled abilities leave the picker open');
  assert.equal(commands.length,5);
  press('r');
  game.s.focus=0;
  press('r');press('1');
  assert.ok(modal.open,'no runes available');
  assert.equal(commands.length,5);
});
