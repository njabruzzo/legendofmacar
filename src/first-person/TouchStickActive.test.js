'use strict';
const assert=require('node:assert/strict');
const bootPlay=require('./PlayHarness');

(async()=>{
  const {listeners,elements}=await bootPlay({coarse:true,audio:{innerWidth:375,innerHeight:667}});
  const {stick}=elements;
  assert.match(elements.game.className,/\btouch\b/);
  const touch=(type,timeStamp,pointerId=1,clientY=480)=>listeners[type]({
    type,timeStamp,pointerId,clientX:60,clientY,pointerType:'touch',isPrimary:pointerId===1,
    target:{closest:()=>null}
  });
  touch('pointerdown',100);
  assert.equal(stick.className,'active');
  touch('pointermove',130,1,440);
  touch('pointerup',150,2);
  assert.equal(stick.className,'active','Only the movement finger can release the stick');
  touch('pointerup',160,1,440);
  assert.equal(stick.className,'');

  touch('pointerdown',200);
  assert.equal(stick.className,'active');
  touch('pointercancel',220);
  assert.equal(stick.className,'');
  touch('pointerdown',240);
  assert.equal(stick.className,'active','A cancelled contact does not prime sneak');
  touch('pointerup',260);
  touch('pointerdown',300);
  touch('pointermove',340,1,440);
  assert.equal(stick.className,'sneak','The sneak marker stays visible while moving');
  touch('pointerup',390,1,440);
  assert.equal(stick.className,'');
  touch('pointerdown',500);
  listeners.blur();
  assert.equal(stick.className,'','Pausing clears movement feedback');
})().catch(error=>{console.error(error);process.exitCode=1;});
