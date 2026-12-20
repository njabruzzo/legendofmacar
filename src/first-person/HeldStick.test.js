'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function lateDrag(ms,{zero=false,keyboard=false}={}){
  const {game:g,listeners,frame}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
  frame(100); // The harness clock starts at 100 ms.
  const {x,y,stamina}=g.p;
  const touch=(type,clientY,timeStamp)=>listeners[type]({
    type,pointerType:'touch',pointerId:1,isPrimary:true,button:0,
    clientX:120,clientY,timeStamp,target:{closest:()=>null}
  });
  if(keyboard)listeners.keydown({key:'w',preventDefault(){}});
  touch('pointerdown',280,205);
  touch('pointermove',230,200+ms-10);
  if(zero){
    frame(0);
    assert.equal(g.p.y,y);
    assert.equal(g.p.stamina,stamina);
  }
  // W walks before the stick moves. Only the last 10 ms belong to the sprint.
  const walk=keyboard?3.62*(ms-10)/1000:0;
  const check=seconds=>{
    assert.equal(g.p.x,x);
    assert.ok(Math.abs(y-g.p.y-walk-6.55*seconds)<1e-8,'Distance: '+(y-g.p.y));
    assert.ok(Math.abs(stamina-g.p.stamina-17*seconds)<1e-8,'Spent: '+(stamina-g.p.stamina));
  };
  frame(ms);
  check(.01);
  frame(16);
  check(.026);
  if(keyboard)listeners.keyup({key:'w',preventDefault(){}});
  touch('pointerup',230,216+ms);
  frame(16);
  check(.026);
}

for(const ms of [20,50,150]){
  test('A held stick starts sprinting 10 ms before a '+ms+' ms frame',()=>lateDrag(ms));
}
for(const keyboard of [false,true]){
  test('A zero-time frame preserves late stick timing, keyboard='+keyboard,()=>lateDrag(150,{zero:true,keyboard}));
}
