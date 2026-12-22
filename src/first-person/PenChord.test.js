'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function chord(manual,touch=false){
  const {game:g,listeners:l,frame}=await boot();
  frame();
  if(manual)l.pointerlockerror();
  const pen=(type,button,buttons,clientX=240)=>l[type]({
    type,pointerId:9,pointerType:'pen',button,buttons,clientX,clientY:160,
    target:{closest:()=>null}
  });
  const guard=type=>l[type]({type,pointerId:7,pointerType:'touch',button:0,
    buttons:type==='pointerdown'?1:0,target:{closest:()=>({dataset:{cmd:'guard'}})}});
  if(touch)guard('pointerdown');
  pen('pointerdown',0,1);
  return {g,pen,guard,frame};
}

for(const manual of [false,true])for(const tipFirst of [false,true]){
  test('Pen barrel guards during look, manual='+manual+', tip lifted first='+tipFirst,async()=>{
    const {g,pen,frame}=await chord(manual);
    pen('pointermove',-1,1,266);
    pen('pointermove',2,3,266);
    frame();
    assert(g.guarding&&g.timers.parry>0,'barrel press must start Block');
    const parry=g.timers.parry,yaw=g.p.yaw;
    pen('pointermove',-1,3,290);
    frame();
    assert.notEqual(g.p.yaw,yaw,'tip continues steering while guarding');
    assert(g.guarding&&g.timers.parry<parry,'holding cannot rearm a parry');
    pen('pointermove',tipFirst?0:2,tipFirst?2:1,290);
    const released=g.p.yaw;
    pen('pointermove',-1,tipFirst?2:1,320);
    frame();
    assert.equal(g.guarding,tipFirst,'only the barrel owns Block');
    assert.equal(g.p.yaw===released,tipFirst,'only the tip owns look');
    pen('pointerup',tipFirst?2:0,0,320);
    frame();
    assert(!g.guarding&&!g.pendingStrike&&!g.timers.swing);
  });
}

for(const end of ['release','cancel','hover','missing barrel']){
  test('Pen barrel chord before the next frame, '+end,async()=>{
    const {g,pen,frame}=await chord(true);
    pen('pointermove',2,3);
    if(end==='cancel')pen('pointercancel',-1,0);
    else if(end==='hover')pen('pointermove',-1,0);
    else{
      pen('pointermove',end==='release'?2:-1,1);
      pen('pointerup',0,0);
    }
    frame();
    assert.equal(g.guarding,end==='release');
    assert(!g.pendingStrike&&!g.timers.swing);
    frame();
    assert(!g.guarding);
  });
}

test('Cancelling the pen chord leaves an existing touch Block held',async()=>{
  const {g,pen,guard,frame}=await chord(true,true);
  pen('pointermove',2,3);
  pen('pointercancel',-1,0);
  frame();
  frame();
  assert(g.guarding);
  guard('pointerup');
  frame();
  assert(!g.guarding&&!g.pendingStrike&&!g.timers.swing);
});

for(const end of ['pointerout','lostpointercapture']){
  test(end+' with only the tip down ends pen Block and keeps look',async()=>{
    const {g,pen,frame}=await chord(true);
    pen('pointermove',2,3);
    frame();
    assert(g.guarding);
    pen(end,-1,1);
    frame();
    assert(!g.guarding,'missing barrel release must end Block');
    const yaw=g.p.yaw;
    pen('pointermove',-1,1,280);
    assert.notEqual(g.p.yaw,yaw,'the tip still owns look');
    pen('pointerup',0,0,280);
    frame();
    assert(!g.guarding&&!g.pendingStrike&&!g.timers.swing);
  });

  test(end+' with only the barrel down ends pen look and keeps Block',async()=>{
    const {g,pen,frame}=await chord(true);
    pen('pointermove',2,3);
    frame();
    assert(g.guarding);
    const yaw=g.p.yaw;
    pen(end,-1,2);
    frame();
    assert(g.guarding,'the barrel still owns Block');
    pen('pointerup',2,0,315);
    frame();
    assert.equal(g.p.yaw,yaw,'a barrel release cannot finish a lost tip drag');
    assert(!g.guarding&&!g.pendingStrike&&!g.timers.swing);
  });
}
