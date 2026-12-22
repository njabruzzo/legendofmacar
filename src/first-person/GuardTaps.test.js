'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const bootPlay=require('./PlayHarness');

test('Block taps survive a slow frame, while held guard and strikes remain independent',async()=>{
  const {game,listeners,frame}=await bootPlay({coarse:true});
  const key=(type,key,code)=>listeners[type]({key,code,preventDefault(){}});
  const touch=(type,cmd,id=1)=>listeners[type]({type,pointerId:id,pointerType:'touch',button:0,
    target:{closest:()=>({dataset:{cmd}})}});
  frame();
  touch('pointerdown','guard');touch('pointerup','guard');
  frame(0);frame();
  assert.ok(game.guarding&&game.timers.parry>0&&game.guardPose>0,'tap between frames enters guard');
  const {x,y,yaw}=game.p;
  assert.equal(game.receive({x:x+Math.sin(yaw),y:y-Math.cos(yaw)}),'parry','frontal strike parried');
  frame();
  assert.equal(game.guarding,false,'released tap does not stick');
  key('keydown','@','Digit2');key('keyup','2','Digit2');
  touch('pointerdown','guard');touch('pointercancel','guard');
  frame();
  assert.ok(game.guarding,'Shift+2 quick tap survives a change of modifier');
  frame();assert.equal(game.guarding,false);
  touch('pointerdown','guard');touch('pointercancel','guard');
  frame();assert.equal(game.guarding,false,'cancelled touch cannot parry');
  listeners.pointerdown({pointerId:2,pointerType:'mouse',button:2,target:{closest:()=>null}});
  listeners.pointerup({pointerId:2,type:'pointerup'});
  frame();assert.ok(game.guarding,'right-click tap');
  frame();assert.equal(game.guarding,false);
  key('keydown','2','Digit2');key('keyup','2','Digit2');
  key('keydown','i','KeyI');key('keydown','i','KeyI');
  frame();frame();assert.equal(game.guarding,false,'opening a panel clears pending guard');
  touch('pointerdown','guard');frame();
  assert.ok(game.guarding);
  const parry=game.timers.parry;
  frame();
  assert.ok(game.guarding&&game.timers.parry<parry,'holding does not refresh parry');
  touch('pointerup','guard');frame();assert.equal(game.guarding,false);
  touch('pointerdown','attack');touch('pointerup','attack');
  assert.ok(game.pendingStrike,'quick Strike remains immediate');
  for(let i=0;i<12;i++)frame();
  assert.equal(game.timers.swing,0,'released Strike cannot repeat');
  key('keydown','!','Digit1');key('keyup','1','Digit1');
  assert.ok(game.pendingStrike,'Shift+1 starts a new swing');
});

test('Pointer lock distinguishes a quick right-button chord from a missing release',async()=>{
  const {game,listeners,frame,document,elements}=await bootPlay();
  document.pointerLockElement=elements.game;
  const mouse=(type,button,buttons)=>listeners[type]({type,pointerType:'mouse',pointerId:1,
    button,buttons,target:{closest:()=>null}});
  frame();
  // Hold left and tap right as the first swing recovers. Only the last button
  // released sends pointerup; intermediate button changes send pointermove.
  mouse('pointerdown',0,1);
  assert.ok(game.pendingStrike);
  for(let i=0;i<11;i++)frame();
  mouse('pointermove',2,3);
  mouse('pointermove',2,1);
  frame();
  assert.ok(game.guarding,'right-button tap guards before the next automatic strike');
  mouse('pointerup',0,0);
  frame();
  assert.equal(game.guarding,false);
  mouse('pointerdown',2,2);
  mouse('pointermove',-1,0);
  frame();
  assert.equal(game.guarding,false,'missing release reconciled without a ghost guard');
});

for(const [name,pointerType,button] of [
  ['pen tip','pen',0],['pen barrel','pen',2],['mouse','mouse',2],['touch','touch',0]
]){
  test(name+' guard tap survives cancellation of a reused pointer ID',async()=>{
    const {game:g,listeners:l,frame}=await bootPlay({coarse:pointerType==='touch'});
    frame();
    const guard={dataset:{cmd:'guard'}};
    const send=type=>l[type]({
      type,pointerType,pointerId:7,isPrimary:true,clientX:210,clientY:140,
      target:{closest:()=>button===0?guard:null},
      button:type==='pointercancel'?-1:button,buttons:type==='pointerdown'?(button===2?2:1):0
    });
    // Both contacts finish before the simulation consumes the first tap.
    send('pointerdown');
    send('pointerup');
    send('pointerdown');
    send('pointercancel');
    for(let i=0;i<3;i++){
      frame();
      assert.equal(!!g.guarding,i===0,'guard on frame '+(i+1));
      assert(!g.pendingStrike&&!g.timers.swing);
    }
  });
}
