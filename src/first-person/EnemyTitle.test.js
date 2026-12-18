'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const [name,expected] of [['Iron & Stone <Guard>','Iron &amp; Stone &lt;Guard>'],[undefined,'Orc'],['','Orc']]){
  test('Restored target shows a readable name for '+String(name),async()=>{
    const {game}=await boot();
    game.spawn(0,['orc'],false);
    Object.assign(game.floor.foes[0][0],{name,x:game.p.x,y:game.p.y-2});
    const data=new Map([[id,JSON.stringify(game.s)]]);
    const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
    assert.ok(h.elements.focus.innerHTML.includes('<h2>'+expected+'</h2>'),h.elements.focus.innerHTML);
    h.listeners.pagehide({});
    if(name)assert.equal(JSON.parse(data.get(id)).floors[1].foes[0][0].name,name);
  });
}
