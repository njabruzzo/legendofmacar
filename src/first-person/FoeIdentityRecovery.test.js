'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const field of ['key','name']){
  test('Preserve rejected enemy '+field+' data and resume the backup before combat',async()=>{
    const {game:g}=await boot();
    g.spawn(0,['orc'],false);
    const foe=g.floor.foes[0][0];
    Object.assign(foe,{x:g.p.x,y:g.p.y-2,mode:'chase',name:'Hall sentinel'});
    g.s.days=7;
    const backup=JSON.stringify(g.s);
    g.s.days=8;
    foe[field]={toString:null};
    const raw=JSON.stringify(g.s);
    const data=new Map([[id,raw],[id+'.safe',backup],[id+'.checkpoint',raw]]);
    const h=await boot({localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
    h.frame();h.frame();
    assert.equal(data.get(id+'.recovery'),raw);
    assert.equal(h.game.s.days,7);
    assert.equal(h.game.floor.foes[0][0].name,'Hall sentinel');
    h.listeners.click({target:{closest:()=>({dataset:{cmd:"load"}})},detail:1});
    h.listeners.click({target:{closest:()=>({dataset:{cmd:'restore'}})},detail:1});
    assert.equal(h.game.s.days,7);
    assert.match(h.elements.modal.innerHTML,/Checkpoint not loaded/);
    assert.equal(data.get(id+'.checkpoint'),raw);
  });
}
