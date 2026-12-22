'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

async function resume(wind=.04,coarse=false){
  const {game}=await boot();
  game.spawn(0,['orc'],false);
  Object.assign(game.floor.foes[0][0],{x:game.p.x,y:game.p.y-1.5,mode:'chase',
    wind,duration:.91,attack:'Slam',aim:Math.PI,yaw:Math.PI});
  game.s.combat={round:1};
  const data=new Map([[id,JSON.stringify(game.s)]]);
  const h=await boot({coarse,localStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}});
  h.game.rng=()=>.99;
  assert.equal(h.game.incoming().seconds,wind);
  return {...h,data,foe:h.game.floor.foes[0][0],hero:h.game.s.party[0]};
}
const press=(h,key)=>h.listeners.keydown({key,preventDefault(){}});

for(const coarse of [false,true])test('Restored Slam allows a delayed Block, touch='+coarse,async()=>{
  const h=await resume(.04,coarse),hp=h.hero.hp;
  h.frame();
  for(let i=0;i<3;i++)h.frame(100);
  assert.equal(h.foe.wind,.04);
  if(coarse)h.listeners.pointerdown({type:'pointerdown',pointerId:1,pointerType:'touch',
    button:0,target:{closest:()=>({dataset:{cmd:'guard'}})}});
  else press(h,'2');
  h.frame(60);
  assert.equal(h.foe.outcome,'parry');
  assert.equal(h.hero.hp,hp);
});

test('Only 450 ms of visible play precede the saved windup, including a split frame',async()=>{
  const h=await resume(),hp=h.hero.hp;
  h.frame(2400);
  assert.equal(JSON.parse(h.data.get(id)).floors[1].foes[0][0].wind,.04);
  h.frame(100);
  h.document.hidden=true;
  h.frame(1000);
  h.document.hidden=false;
  h.frame(1000);
  for(let i=0;i<3;i++)h.frame(100);
  assert.equal(h.foe.wind,.04);
  h.frame(70);
  assert.ok(Math.abs(h.foe.wind-.02)<1e-8);
  assert.equal(h.hero.hp,hp);
  h.frame(25);
  assert.equal(h.foe.outcome,'hit');
  assert.ok(h.hero.hp<hp);
  const after=h.hero.hp;
  h.frame(100);
  assert.equal(h.hero.hp,after);
});

for(const [action,key] of [['movement','w'],['attack','1'],['Dodge',' ']]){
  test(action+' immediately releases the opening hold',async()=>{
    const h=await resume();
    h.frame();
    h.frame(100);
    assert.equal(h.foe.wind,.04);
    const y=h.game.p.y;
    press(h,key);
    h.frame(10);
    assert.ok(Math.abs(h.foe.wind-.03)<1e-8);
    if(action==='movement')assert.ok(h.game.p.y<y);
    if(action==='attack')assert.ok(h.game.timers.swing>0);
    if(action==='Dodge')assert.ok(h.game.timers.evade>0);
  });
}

test('Leaving during the opening hold saves the original attack time and aim',async()=>{
  const h=await resume();
  h.frame();
  h.frame(125);
  h.listeners.pagehide({});
  const saved=JSON.parse(h.data.get(id)).floors[1].foes[0][0];
  assert.equal(saved.wind,.04);
  assert.equal(saved.aim,Math.PI);
  assert.equal(saved.attack,'Slam');
});

test('The opening hold excludes ordinary windups and never starts in ongoing play',async()=>{
  for(const seconds of [.20,.25]){
    const h=await resume(seconds);
    h.frame();
    h.frame(100);
    assert.ok(Math.abs(h.foe.wind-(seconds-.1))<1e-8);
    h.frame(60);
    assert.ok(Math.abs(h.foe.wind-(seconds-.16))<1e-8);
  }
});
