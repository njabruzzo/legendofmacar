'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const slot of ['primary','backup']){
  test('HUD tracks a temporary '+slot+' write failure without hiding the room',async()=>{
    const data=new Map();
    let blocked=true;
    const localStorage={
      getItem:key=>data.get(key)??null,
      setItem(key,value){
        if(blocked&&key.endsWith('.safe')===(slot==='backup'))throw Error('quota');
        data.set(key,value);
      }
    };
    const {game,frame,elements}=await boot({localStorage});
    frame(2600);
    assert.match(elements.place.innerHTML,slot==='primary'?/Autosave failed/:/Backup failed/);
    assert.ok(elements.place.innerHTML.includes(game.room.name));
    blocked=false;
    frame(2600);
    assert.match(elements.place.innerHTML,/Legend of Macar/);
    assert.doesNotMatch(elements.place.innerHTML,/failed/);
    assert.ok(data.has('legendofmacar.underworld.book1.v2.safe'));
  });
}
