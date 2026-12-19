'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function digSite(){
  const {game:g,frame,elements,document,listeners}=await boot({coarse:true});
  g.floor.lever=true;
  g.travel(2);
  const mound=g.items.find(item=>item.act==='dig');
  g.s.ix=mound.ix;
  g.alert(mound.ix);
  for(const foe of g.floor.foes[mound.ix])foe.hp=0;
  g.cleanup();
  Object.assign(g.p,{x:mound.x+.85,y:mound.y+.32,yaw:Math.atan2(-.85,.32)});
  frame(100);
  assert.match(elements.prompt.innerHTML,/Dig loose earth/);
  const target={dataset:{cmd:'use'},closest:()=>target};
  document.elementFromPoint=()=>target;
  const send=(type,extra={})=>listeners[type]({type,pointerType:'touch',pointerId:9,isPrimary:true,
    button:0,clientX:155,clientY:260,target,detail:type==='click'?1:0,preventDefault(){},...extra});
  return {g,send,listeners,document};
}

test('Primary touch digs on release even when the browser omits click',async()=>{
  const {g,send}=await digSite();
  send('pointerdown');
  assert.equal(g.floor.dig??0,0);
  send('pointerup');
  assert.equal(g.floor.dig,1);
});

test('A native touch click following Use cannot dig a second time',async()=>{
  const {g,send}=await digSite();
  send('pointerdown');
  send('pointerup');
  send('click');
  assert.equal(g.floor.dig,1);
  send('click',{pointerId:-1,pointerType:'',detail:0});
  assert.equal(g.floor.dig,2,'Keyboard or assistive activation remains independent');
});

test('Cancelled touch and release off Use leave digging to the keyboard',async()=>{
  const {g,send,listeners,document}=await digSite();
  send('pointerdown');
  send('pointercancel');
  send('pointerdown');
  document.elementFromPoint=()=>null;
  send('pointerup');
  assert.equal(g.floor.dig??0,0);
  listeners.keydown({key:'e',preventDefault(){}});
  assert.equal(g.floor.dig,1);
});

test('A delayed compatibility click cannot dig again through a rebuilt prompt',async()=>{
  const {g,send}=await digSite();
  send('pointerdown');
  send('pointerup');
  const menu={dataset:{cmd:'menu'},closest:()=>menu};
  send('pointerdown',{target:menu,pointerId:10});
  const next={dataset:{cmd:'use'},closest:()=>next};
  send('click',{target:next,pointerType:undefined,pointerId:undefined});
  assert.equal(g.floor.dig,1);
});
