'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function startDrag(){
  const {listeners,game:g,frame}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
  frame(100);
  const {x,y}=g.p;
  const send=(type,clientY,timeStamp)=>listeners[type]({
    type,pointerType:'touch',pointerId:1,isPrimary:true,button:0,
    clientX:120,clientY,timeStamp,target:{closest:()=>null}
  });
  send('pointerdown',280,210);
  send('pointermove',230,220);
  const distance=()=>{
    assert.equal(g.p.x,x);
    return y-g.p.y;
  };
  return {frame,distance,listeners,send,game:g,end:(type='pointerup')=>send(type,230,330)};
}

test('A complete stick drag between frames moves forward once within its duration',async()=>{
  const {frame,distance,end}=await startDrag();
  end();
  frame(150);
  const moved=distance();
  // Full sprint is 6.55 m/s. The finger was down for only 120 of the 150 ms.
  assert(moved>0&&moved<=6.55*.12+1e-8,'Unexpected displacement: '+moved);
  frame(50);
  frame(50);
  assert.equal(distance(),moved);
});

test('A sampled stick drag stops on release without another step',async()=>{
  const {frame,distance,end}=await startDrag();
  frame(100);
  const moved=distance();
  assert(moved>0);
  end();
  frame(50);
  assert.equal(distance(),moved);
});

test('Cancelling a stick drag between frames leaves no movement',async()=>{
  const {frame,distance,end}=await startDrag();
  end('pointercancel');
  frame(150);
  frame(50);
  assert.equal(distance(),0);
});

test('A pending stride cannot cross a pause and resume',async()=>{
  const {frame,distance,end,listeners,game}=await startDrag();
  end();
  const before=game.time;
  listeners.blur();
  listeners.click({target:{closest:()=>({dataset:{cmd:'close'}})},detail:0});
  frame(150);
  frame(50);
  assert(game.time>before);
  assert.equal(distance(),0);
});

test('A fresh stick contact replaces an unsampled stride',async()=>{
  const {frame,distance,end,send}=await startDrag();
  end();
  send('pointerdown',280,340);
  frame(150);
  assert.equal(distance(),0);
});

test('A zero-time frame cannot consume an unsampled drag',async()=>{
  const {frame,distance,end}=await startDrag();
  end();
  frame(0);
  assert.equal(distance(),0);
  frame(150);
  assert(distance()>0);
});

for(const recenter of [false,true]){
  test('Holding the stick at rest adds no movement to a short drag, recenter='+recenter,async()=>{
    const {listeners,game:g,frame}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
    frame(100);
    const {x,y}=g.p;
    const send=(type,clientY,timeStamp)=>listeners[type]({
      type,pointerType:'touch',pointerId:1,isPrimary:true,button:0,
      clientX:120,clientY,timeStamp,target:{closest:()=>null}
    });
    send('pointerdown',280,210);
    for(let i=0;i<5;i++)frame(100);
    send('pointermove',230,720);
    if(recenter)send('pointermove',280,745);
    send('pointerup',recenter?280:230,750);
    frame(150);
    // Only the final 30 ms of a 540 ms contact were spent pushing forward.
    const moved=y-g.p.y;
    if(recenter)assert.equal(moved,0);
    else assert(moved>0&&moved<=6.55*.03+1e-8,'Unexpected displacement: '+moved);
    frame(100);
    assert.equal(g.p.x,x);
    assert.equal(y-g.p.y,moved);
  });
}

test('Reversing only at release does not replay the hold backwards',async()=>{
  const {frame,distance,send}=await startDrag();
  send('pointerup',330,330);
  frame(150);
  assert.equal(distance(),0);
});

test('Releasing C after lifting the stick cannot turn a quiet drag into a sprint',async()=>{
  const {frame,distance,end,listeners,game}=await startDrag();
  const stamina=game.p.stamina;
  listeners.keydown({key:'c',preventDefault(){}});
  end();
  listeners.keyup({key:'c',preventDefault(){}});
  frame(150);
  frame(50);
  assert.equal(distance(),0);
  assert.equal(game.p.stamina,stamina);
  assert(!game.running&&!game.sneak);
});

for(const recenter of [false,true])for(const cancel of [false,true]){
  test('A fresh reversal after a sampled stride, recenter='+recenter+', cancel='+cancel,async()=>{
    const {frame,distance,send}=await startDrag();
    frame(100);
    const forward=distance();
    assert(forward>0);
    if(recenter)send('pointermove',280,325);
    send('pointermove',330,330);
    send(cancel?'pointercancel':'pointerup',330,350);
    frame(50);
    // Only the final 20 ms belong to the backward stride.
    const expected=forward-(cancel?0:3.62*.02);
    assert(Math.abs(distance()-expected)<1e-8);
    frame(50);
    assert(Math.abs(distance()-expected)<1e-8);
  });
}

for(const key of ['w','ArrowUp'])test('A brief side drag while holding '+key+' survives a missed frame',async()=>{
  async function walk(sample){
    const {listeners,game:g,frame}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
    frame(100);
    const {x,y}=g.p;
    listeners.keydown({key,preventDefault(){}});
    const touch=(type,clientX,timeStamp)=>listeners[type]({
      type,pointerType:'touch',pointerId:1,isPrimary:true,button:0,
      clientX,clientY:280,timeStamp,target:{closest:()=>null}
    });
    touch('pointerdown',120,200);
    touch('pointermove',170,200);
    if(sample)frame(30);
    touch('pointerup',170,230);
    frame(sample?70:100);
    return {right:g.p.x-x,forward:y-g.p.y};
  }
  const sampled=await walk(true),missed=await walk(false);
  assert(sampled.right>0);
  assert(Math.abs(sampled.right-missed.right)<1e-8,'Strafe '+missed.right);
  assert(Math.abs(sampled.forward-missed.forward)<1e-8);
});

for(const sprintFirst of [false,true])for(const cancel of [false,true]){
  test('A short drag changes pace before release, sprint first='+sprintFirst+', cancel='+cancel,async()=>{
    const {frame,send,game:g}=await startDrag();
    const {y,stamina}=g.p;
    // Begin a new drag after cancelling the fixture's forward movement.
    send('pointercancel',230,225);
    send('pointerdown',280,230);
    send('pointermove',sprintFirst?230:261,240);
    send('pointermove',sprintFirst?261:230,260);
    send(cancel?'pointercancel':'pointerup',sprintFirst?261:230,300);
    frame(0);
    frame(120);
    const sprint=sprintFirst?.02:.04;
    const moved=cancel?0:6.55*sprint+1.81*(.06-sprint);
    assert(Math.abs(y-g.p.y-moved)<1e-8,'Distance '+(y-g.p.y));
    assert(Math.abs(stamina-g.p.stamina-(cancel?0:17*sprint))<1e-8);
    frame(80);
    assert(Math.abs(y-g.p.y-moved)<1e-8);
  });
}

test('A late released sprint preserves recovery before and after the drag',async()=>{
  async function run(sampled){
    const {game:g,listeners,frame}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
    const touch=(type,clientY,timeStamp)=>listeners[type]({
      type,pointerType:'touch',pointerId:1,isPrimary:true,button:0,
      clientX:120,clientY,timeStamp,target:{closest:()=>null}
    });
    frame(100);
    g.p.stamina=40;
    if(sampled)frame(70);
    touch('pointerdown',280,270);
    touch('pointermove',230,270);
    if(sampled)frame(30);
    touch('pointerup',230,300);
    frame(sampled?20:120);
    return {stamina:g.p.stamina,delay:g.s.regenSeconds};
  }
  const missed=await run(false),sampled=await run(true);
  assert(Math.abs(missed.stamina-sampled.stamina)<1e-8);
  assert(Math.abs(missed.delay-sampled.delay)<1e-8);
});
