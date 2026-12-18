'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

async function resume(fields,coarse=false){
  const {game:g}=await boot();
  g.spawn(0,['orc'],false);
  Object.assign(g.floor.foes[0][0],{x:g.p.x,y:g.p.y-1.5,mode:'chase',
    wind:.04,duration:.91,attack:'Slam',aim:Math.PI,yaw:Math.PI},fields);
  g.s.combat={round:1};
  const raw=JSON.stringify(g.s);
  return boot({coarse,localStorage:{getItem:k=>k===id?raw:null,setItem(){}}});
}

for(const coarse of [false,true]){
  test('Quick guard parries a saved Slam during a slow frame, touch='+coarse,async()=>{
    const invalid={toString:null};
    const h=await resume({recovery:invalid,stagger:invalid,flash:invalid,resetStep:invalid},coarse);
    assert.equal(h.game.incoming().seconds,.04);
    h.frame();
    if(coarse){
      for(const type of ['pointerdown','pointerup'])h.listeners[type]({type,pointerId:1,
        pointerType:'touch',button:0,target:{closest:()=>({dataset:{cmd:'guard'}})}});
    }else{
      for(const type of ['keydown','keyup'])h.listeners[type]({key:'2',code:'Digit2',preventDefault(){}});
    }
    h.frame(125);
    assert.equal(h.game.floor.foes[0][0].outcome,'parry');
    h.frame();
    assert.equal(h.game.guarding,false);
  });
}
test('Saved recovery and stagger retain their remaining windows',async()=>{
  const h=await resume({wind:0,recovery:.25,stagger:.75,flash:.12,resetStep:.2});
  const m=h.game.floor.foes[0][0];
  assert.deepEqual([m.recovery,m.stagger,m.flash,m.resetStep],[.25,.75,.12,.2]);
});
