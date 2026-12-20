'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function campByBarrel(action='rest'){
  const {game:g,frame,elements,document,listeners}=await boot({coarse:true,audio:{innerWidth:480,innerHeight:280}});
  const barrel=g.area.props.find(p=>p.name==='Barrel'&&p.h>1);
  Object.assign(g.p,{x:34.348,y:61.217,pitch:-.65});
  g.p.yaw=Math.atan2(barrel.x-g.p.x,g.p.y-barrel.y);
  g.s.party[0].hp=g.s.bag.rations=1;
  g.roll=()=>20;
  frame(100);
  assert.equal(g.nearby()?.act,'barrel');
  const button=cmd=>({dataset:{cmd},closest(){return this;}});
  const rest=button(action),use=button('use');
  document.elementFromPoint=()=>use;
  const tap=(target,id,timeStamp,x=262)=>{
    for(const type of ['pointerdown','pointerup','click'])
      listeners[type]({type,target,pointerType:'touch',pointerId:id,isPrimary:true,isTrusted:true,
        button:0,clientX:x,clientY:196,detail:type==='click'?1:0,timeStamp:timeStamp+(type==='pointerdown'?0:8)});
  };
  listeners.click({target:button('camp'),detail:1});
  assert(elements.modal.open);
  tap(rest,10,1000);
  assert(!elements.modal.open);
  if(action==='close')return {g,use,tap,listeners};
  assert.equal(g.s.days,2);
  assert.equal(g.s.bag.rations,0);
  assert.equal(g.s.party[0].hp,g.s.party[0].max);
  assert.equal(g.nearby()?.act,'barrel');
  return {g,use,tap,listeners};
}

test('A repeat tap on Rest cannot search the barrel exposed beneath the dialog',async()=>{
  const {g,use,tap}=await campByBarrel();
  tap(use,11,1120);
  assert(!g.floor.searched.includes(0),'Rest repeat searched the barrel');
  assert.equal(g.s.bag.rations,0);
  tap(use,12,1220);
  assert(g.floor.searched.includes(0),'A fresh Use still works');
});

for(const mode of ['elsewhere','later','keyboard'])test('Rest allows deliberate Use '+mode,async()=>{
  const {g,use,tap,listeners}=await campByBarrel();
  if(mode==='keyboard')listeners.click({target:use,detail:0});
  else if(mode==='later')tap(use,11,1259);
  else tap(use,11,1120,249);
  assert(g.floor.searched.includes(0));
});

test('Closing camp without resting leaves the next Use available immediately',async()=>{
  const {g,use,tap}=await campByBarrel('close');
  tap(use,11,1120);
  assert(g.floor.searched.includes(0));
  assert.equal(g.s.days,1);
});
