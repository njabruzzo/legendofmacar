'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const coarse of [false,true]){
  test((coarse?'Touch':'Keyboard')+' map ignores obsolete seals without losing open vaults',async()=>{
    const {game}=await boot();
    const ordinary=game.world.areas.find(a=>!a.secret);
    const vault=game.world.areas.find(a=>a.secret);
    const open={[ordinary.ix]:true,[vault.ix]:true};
    game.floor.open=open;
    game.floor.visited=[...new Set([0,ordinary.ix,vault.ix])];
    const data=new Map([[id,JSON.stringify(game.s)]]);
    const h=await boot({coarse,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
    const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    if(coarse)click('map');else h.listeners.keydown({key:'m',preventDefault(){}});
    assert(h.elements.modal.open);
    const html=h.elements.modal.innerHTML;
    assert.equal((html.match(/fill="#62e7ce"/g)||[]).length,1);
    assert.doesNotMatch(html,/NaN/);
    click('close');
    h.listeners.pagehide({});
    assert.deepEqual(JSON.parse(data.get(id)).floors[1].open,open);
  });
}
