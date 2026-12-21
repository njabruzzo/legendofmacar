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

for(const sprintFirst of [false,true])test('A late stick change '+(sprintFirst?'ends':'starts')+' sprint at the input time',async()=>{
  const {game:g,listeners,frame}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
  const touch=(type,clientY,timeStamp)=>listeners[type]({
    type,pointerType:'touch',pointerId:1,isPrimary:true,button:0,
    clientX:120,clientY,timeStamp,target:{closest:()=>null}
  });
  frame(100);
  touch('pointerdown',280,200);
  touch('pointermove',sprintFirst?230:261,200);
  frame(50);
  const {y,stamina}=g.p;
  touch('pointermove',sprintFirst?261:230,340);
  frame(100);
  const sprint=sprintFirst?.09:.01;
  assert(Math.abs(stamina-g.p.stamina-17*sprint)<1e-8,'Spent '+(stamina-g.p.stamina));
  assert(Math.abs(y-g.p.y-6.55*sprint-1.81*(.1-sprint))<1e-8);
  assert.equal(g.running,!sprintFirst);
});

for(const sampled of [false,true])for(const sprintFirst of [false,true])test('Two held stick pace changes survive a missed frame, sampled='+sampled+', sprint first='+sprintFirst,async()=>{
  const {game:g,listeners,frame}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
  const touch=(type,clientY,timeStamp)=>listeners[type]({
    type,pointerType:'touch',pointerId:1,isPrimary:true,button:0,
    clientX:120,clientY,timeStamp,target:{closest:()=>null}
  });
  frame(100);
  touch('pointerdown',280,200);
  touch('pointermove',sprintFirst?230:261,200);
  if(sampled)frame(50);
  const start=sampled?250:200;
  const {y,stamina}=g.p;
  touch('pointermove',sprintFirst?261:230,start+20);
  touch('pointermove',sprintFirst?230:261,start+50);
  frame(0);
  frame(100);
  const sprint=sprintFirst?.07:.03;
  assert(Math.abs(stamina-g.p.stamina-17*sprint)<1e-8,'Spent '+(stamina-g.p.stamina));
  assert(Math.abs(y-g.p.y-6.55*sprint-1.81*(.1-sprint))<1e-8);
  assert.equal(g.running,sprintFirst);
});

for(const released of [false,true])for(const sneak of [false,true])
test('A short analog drag keeps both walking speeds, released='+released+', sneak='+sneak,async()=>{
  const {game:g,listeners,frame}=await boot({coarse:true,audio:{innerWidth:390,innerHeight:844}});
  const touch=(type,dy,timeStamp,id=2)=>listeners[type]({
    type,pointerType:'touch',pointerId:id,isPrimary:true,button:0,
    clientX:80,clientY:620-dy,timeStamp,target:{closest:()=>null}
  });
  frame(100);
  if(sneak){
    touch('pointerdown',0,150,1);
    touch('pointerup',0,180,1);
  }
  const {y,stamina}=g.p;
  touch('pointerdown',0,200);
  touch('pointermove',15,210);
  touch('pointermove',30,250);
  if(released)touch('pointerup',30,280);
  frame(100);
  const speed=sneak?1.68:3.62;
  const expected=speed*(15*.04+30*(released?.03:.05))/38;
  assert(Math.abs(y-g.p.y-expected)<1e-8,'Distance: '+(y-g.p.y));
  assert.equal(g.p.stamina,stamina);
  if(!released)touch('pointerup',30,300);
  frame(50);
  assert(Math.abs(y-g.p.y-expected)<1e-8);
});
