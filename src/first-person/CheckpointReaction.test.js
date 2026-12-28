'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

for(const coarse of [false,true])for(const wind of [.04,.25]){
  test('Manual checkpoint gives the same Slam warning as reopening, touch='+coarse+', wind='+wind,async()=>{
    const {game:seed}=await boot();
    seed.spawn(0,['orc'],false);
    Object.assign(seed.floor.foes[0][0],{x:seed.p.x,y:seed.p.y-1.5,mode:'chase',
      wind,duration:.91,attack:'Slam',aim:Math.PI,yaw:Math.PI});
    seed.s.combat={round:1};
    const data=new Map();
    const h=await boot({coarse,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
    data.set(id+'.checkpoint',JSON.stringify(seed.s));
    const click=cmd=>h.listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:0});
    click('menu');click('load');click('restore');
    const g=h.game,foe=g.floor.foes[0][0],hp=g.s.party[0].hp;
    g.rng=()=>.99;
    assert.equal(g.incoming().seconds,wind);
    h.frame();h.frame(100);
    if(wind>=.2){
      assert.ok(Math.abs(foe.wind-(wind-.1))<1e-8);
      return;
    }
    h.frame(100);h.frame(100);
    assert.equal(foe.wind,wind);
    if(coarse)h.listeners.pointerdown({type:'pointerdown',pointerId:1,pointerType:'touch',
      button:0,target:{closest:()=>({dataset:{cmd:'guard'}})}});
    else h.listeners.keydown({key:'2',preventDefault(){}});
    h.frame(60);
    assert.equal(foe.outcome,'parry');
    assert.equal(g.s.party[0].hp,hp);
  });
}
