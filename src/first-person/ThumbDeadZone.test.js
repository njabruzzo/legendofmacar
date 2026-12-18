'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function controls(){
  const h=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
  h.frame();
  const move=(type,dy,at=0,id=1)=>h.listeners[type]({
    type,pointerId:id,pointerType:'touch',button:0,timeStamp:at,clientX:120,clientY:280-dy,
    target:{closest:()=>null}
  });
  move('pointerdown',0);
  return {...h,move};
}

test('Thumb drift inside a tap neither walks nor redirects the default backward dodge',async()=>{
  const {game:g,frame,move,listeners}=await controls();
  const {x,y}=g.p;
  move('pointermove',6,40);
  frame();
  assert.equal(g.p.x,x);
  assert.equal(g.p.y,y);
  listeners.click({target:{closest:()=>({dataset:{cmd:'dodge'}})},detail:1});
  frame();
  assert(g.p.y>y);
});

test('A tap with drift still primes sneak and returning to center stops motion',async()=>{
  const {game:g,frame,move}=await controls();
  move('pointermove',4,20);
  move('pointerup',4,70);
  move('pointerdown',0,180,2);
  move('pointermove',7,210,2);
  const y=g.p.y;
  frame();
  assert(g.sneak&&g.p.y<y);
  const stopped=g.p.y;
  move('pointermove',3,250,2);
  frame();
  assert.equal(g.p.y,stopped);
});
