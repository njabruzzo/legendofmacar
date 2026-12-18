'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const coarse of [false,true]){
  test('Journal returns a saved custom marker to the quest, touch='+coarse,async()=>{
    const data=new Map();
    const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
    const first=await boot({localStorage});
    const target=first.game.world.areas.find(a=>a.ix&&!a.exits.includes(0));
    first.game.command('pin',target.ix);
    first.listeners.pagehide({});
    const {game:g,listeners,elements}=await boot({coarse,localStorage});
    const click=(cmd,arg)=>listeners.click({target:{closest:()=>({dataset:{cmd,arg}})},detail:1});
    const open=()=>coarse?click('journal'):listeners.keydown({key:'j',preventDefault(){}});
    open();
    assert.ok(elements.modal.innerHTML.includes('Compass marker · '+g.guide.name));
    const button=elements.modal.innerHTML.match(/data-cmd="pin" data-arg="(\d+)"[^>]*>Track quest/);
    assert.ok(button);
    assert.equal(g.floor.pin,target.ix);
    click('pin',button[1]);
    assert.equal(elements.modal.open,false);
    assert.equal(g.guide.name,'Pordum');
    assert.equal(JSON.parse(data.get(id)).floors[1].pin,undefined);
    assert.match(elements.compass.innerHTML,/Pordum/);
    open();
    assert.doesNotMatch(elements.modal.innerHTML,/Compass marker|data-cmd="pin"/);
  });
}
