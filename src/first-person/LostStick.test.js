'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('A new touch sequence releases an abandoned movement stick',async()=>{
  const {listeners,game,frame}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
  frame();
  const send=(type,id,x,y)=>listeners[type]({type,pointerType:'touch',pointerId:id,isPrimary:true,
    button:0,clientX:x,clientY:y,target:{closest:()=>null}});
  send('pointerdown',1,120,280);
  send('pointermove',1,120,230);
  frame();
  assert(game.running);
  // No release or cancellation reached the document before the next gesture.
  send('pointerdown',3,700,200);
  const y=game.p.y;
  frame();frame();
  assert.equal(game.p.y,y);
  assert(!game.running);
  send('pointerup',3,700,200);
  send('pointerdown',4,120,280);
  send('pointermove',4,120,230);
  frame();
  assert(game.running);
});

test('A lost look release cannot block the next primary drag',async()=>{
  const {listeners,game,frame}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
  frame();
  const send=(type,id,x,isPrimary)=>listeners[type]({type,pointerType:'touch',pointerId:id,isPrimary,
    button:0,clientX:x,clientY:200,target:{closest:()=>null}});
  const yaw=game.p.yaw;
  send('pointerdown',1,700,true);
  send('pointerdown',2,700,false);
  send('pointermove',2,760,false);
  assert.equal(game.p.yaw,yaw);
  send('pointerdown',3,700,true);
  send('pointermove',3,760,true);
  assert.notEqual(game.p.yaw,yaw);
});

for(const end of ['lostpointercapture','pointerout']){
  test('A released movement thumb stops on '+end+' without a pointerup',async()=>{
    const {listeners,game,frame}=await boot({coarse:true,audio:{innerWidth:390,innerHeight:844}});
    frame(50);
    const touch=(type,id,x,y,at,buttons=1)=>listeners[type]?.({
      type,pointerType:'touch',pointerId:id,isPrimary:id===2,buttons,button:0,
      clientX:x,clientY:y,timeStamp:at,target:{closest:()=>null}
    });
    touch('pointerdown',2,80,620,151);
    touch('pointermove',2,80,575,160);
    touch('pointerdown',3,315,510,165);
    frame(50);
    assert(game.running);
    // A capture handoff with contact, or the end of another touch, cannot stop us.
    touch(end,2,80,575,201);
    touch(end,4,140,520,205,0);
    frame(50);
    assert(game.running);
    // No pointerup reached the document. Only the movement thumb has lifted.
    touch(end,2,80,575,251,0);
    const {x,y,yaw}=game.p;
    touch('pointermove',3,340,510,255);
    frame(50);
    assert.notEqual(game.p.yaw,yaw);
    assert(!game.running);
    assert.equal(game.p.x,x);
    assert.equal(game.p.y,y);
  });

  test('Keyboard movement survives a missing thumb release detected by '+end,async()=>{
    const {listeners,game,frame}=await boot({coarse:true,audio:{innerWidth:390,innerHeight:844}});
    frame(50);
    listeners.keydown({key:'d',preventDefault(){}});
    const touch={pointerType:'touch',pointerId:2,isPrimary:true,buttons:1,button:0,
      clientX:80,clientY:620,target:{closest:()=>null}};
    listeners.pointerdown({...touch,type:'pointerdown',timeStamp:151});
    listeners.pointermove({...touch,type:'pointermove',clientY:575,timeStamp:160});
    frame(50);
    const {x,y}=game.p;
    listeners[end]?.({...touch,type:end,buttons:0,clientY:575,timeStamp:201});
    frame(50);
    assert(game.p.x>x);
    assert.equal(game.p.y,y);
  });
}

for(const end of ['lostpointercapture','pointerout'])for(const cmd of ['guard','attack']){
  test('Released touch stops '+cmd+' on '+end+' while the stick stays held',async()=>{
    const {listeners,game,frame}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
    frame(50);
    const send=(type,id,buttons=1)=>listeners[type]({type,pointerType:'touch',pointerId:id,
      isPrimary:id===1,button:0,buttons,clientX:id===1?120:710,clientY:type==='pointermove'?240:280,
      target:{closest:()=>id===1?null:{dataset:{cmd}}}});
    send('pointerdown',1);
    send('pointerdown',2);
    send(end,2);
    send(end,3,0);
    frame(50);
    assert.ok(cmd==='guard'?game.guarding:game.pendingStrike);
    send(end,2,0);
    for(let i=0;i<24;i++)frame(50);
    assert.ok(!game.guarding&&!game.pendingStrike&&!game.timers.swing);
    const y=game.p.y;
    send('pointermove',1);
    frame(50);
    assert.ok(game.p.y<y);
  });
}

for(const pointerType of ['pen','mouse'])for(const end of ['lostpointercapture','pointerout']){
  for(const block of [false,true])test(pointerType+' releases '+(block?'Block':'Strike')+' on '+end+' without waiting for another move',async()=>{
    const {game:g,listeners,frame}=await boot();
    frame();
    const held={pointerType,pointerId:6,button:block?2:0,buttons:block?2:1,
      target:{closest:()=>block?null:{dataset:{cmd:'attack'}}}};
    listeners.pointerdown(held);
    listeners[end]({...held,type:end});
    frame();
    assert.ok(block?g.guarding:g.pendingStrike);
    listeners[end]({...held,type:end,buttons:0});
    for(let i=0;i<24;i++)frame(50);
    assert.ok(!g.guarding&&!g.pendingStrike&&!g.timers.swing);
  });
}
