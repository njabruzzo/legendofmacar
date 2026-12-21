'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function controls(){
  const {game:g,listeners:l,frame,elements}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
  frame();
  const touch=(type,id,at,x=120,y=280,cmd)=>l[type]({
    type,pointerId:id,pointerType:'touch',button:0,timeStamp:at,clientX:x,clientY:y,
    target:{closest:()=>cmd?{dataset:{cmd}}:null}
  });
  const tap=()=>{touch('pointerdown',1,0);touch('pointerup',1,75);};
  const drag=(at=210,x=120)=>{touch('pointerdown',2,at,x);touch('pointermove',2,at+20,x,230);frame();};
  const key=(type,key)=>l[type]({key,preventDefault(){}});
  return {g,l,frame,elements,touch,tap,drag,key};
}

test('Tap then drag sneaks with a new pointer, leaving look and strike independent',async()=>{
  const {g,frame,elements,touch,tap,drag}=await controls();
  const {y,yaw,stamina}=g.p;
  tap();drag(210,134);
  assert(g.sneak&&!g.running&&g.p.y<y);
  assert.equal(g.p.stamina,stamina);
  assert.equal(elements.stick.className,'sneak');
  touch('pointerdown',3,260,590,160);touch('pointermove',3,290,620,160);
  touch('pointerdown',4,300,760,320,'attack');
  assert(g.p.yaw!==yaw&&g.pendingStrike);
  touch('pointercancel',3,310);touch('pointerup',4,340);frame();
  assert(g.sneak);
  touch('pointerup',2,355);frame();
  assert(!g.sneak&&!g.running);
  assert.equal(elements.stick.className,'');
});

test('A single slow drag walks, extending it sprints, returning to center cannot prime sneak',async()=>{
  const {g,frame,touch,drag}=await controls();
  const y=g.p.y;
  touch('pointerdown',1,0);touch('pointermove',1,40,120,273);frame();
  assert(g.p.y<y&&!g.sneak&&!g.running);
  touch('pointermove',1,80,120,225);frame();
  assert(g.running&&!g.sneak);
  touch('pointermove',1,100);touch('pointerup',1,120);drag();
  assert(g.running&&!g.sneak);
});

test('Only a short uninterrupted tap near the next press primes sneak',async()=>{
  for(const reason of ['expired','far','held','cancelled','other','menu','blur']){
    const {g,l,frame,tap,touch,drag,key}=await controls();
    if(reason==='held'||reason==='cancelled'){
      touch('pointerdown',1,0);
      if(reason==='held')touch('pointerup',1,205);
      else touch('pointercancel',1,110);
    }else tap();
    if(reason==='other')touch('pointerdown',5,120,520,160);
    if(reason==='menu'||reason==='blur'){
      if(reason==='menu')key('keydown','Escape');else l.blur();
      l.click({target:{closest:()=>({dataset:{cmd:'close'}})}});frame();
    }
    drag(reason==='expired'?376:250,reason==='far'?170:120);
    assert(g.running&&!g.sneak,reason);
  }
});

test('Cancelling the active thumb does not release keyboard C or prime another gesture',async()=>{
  const {g,key,frame,tap,touch}=await controls();
  tap();touch('pointerdown',2,180);frame();assert(g.sneak);
  key('keydown','c');touch('pointercancel',2,195);frame();assert(g.sneak);
  key('keyup','c');touch('pointerdown',3,240);frame();assert(!g.sneak);
});

for(const end of ['pointerup','pointercancel']){
  test('Short touch sneak between frames ends with '+end,async()=>{
    const {g,frame,touch,tap}=await controls();
    const {y,stamina}=g.p;
    tap();
    touch('pointerdown',2,140);
    touch('pointermove',2,160,120,230);
    touch(end,2,190,120,230);
    frame(100);
    const expected=end==='pointerup'?1.68*.03:0;
    assert(Math.abs(y-g.p.y-expected)<1e-8);
    assert.equal(g.p.stamina,stamina);
    assert(!g.running&&!g.sneak);
    frame(100);
    assert(Math.abs(y-g.p.y-expected)<1e-8);
  });
}

for(const keyFirst of [true,false]){
  test('A short stick stride starts under C and stays quiet when '+(keyFirst?'C':'the stick')+' lifts first',async()=>{
    const {g,frame,touch,key}=await controls();
    const {y,stamina}=g.p;
    key('keydown','c');
    touch('pointerdown',1,140);
    touch('pointermove',1,160,120,230);
    if(keyFirst)key('keyup','c');
    touch('pointerup',1,190,120,230);
    if(!keyFirst)key('keyup','c');
    frame(100);
    assert(Math.abs(y-g.p.y-1.68*.03)<1e-8,'Distance '+(y-g.p.y));
    assert.equal(g.p.stamina,stamina);
    assert(!g.running&&!g.sneak);
    const stopped=g.p.y;
    frame(100);
    assert.equal(g.p.y,stopped);
  });
}

for(const end of ['pointerup','pointercancel','lostpointercapture','pointerout']){
  test('Edge drag keeps its original direction and clears the held ring on '+end,async()=>{
    const {g,l,frame,touch,elements}=await controls();
    const x=g.p.x;
    touch('pointerdown',1,100,16,280);
    touch('pointermove',1,110,16,230);
    frame(50);
    assert.equal(elements.stick.className,'active');
    assert.equal(g.p.x,x);
    assert(g.running);
    l[end]({type:end,pointerType:'touch',pointerId:1,buttons:0,clientX:16,clientY:230,timeStamp:150});
    frame(50);
    assert.equal(elements.stick.className,'');
    assert(!g.running);
  });
}
