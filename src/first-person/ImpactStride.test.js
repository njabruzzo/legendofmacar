'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

async function gallery(){
  const {game:g,frame}=await boot();
  for(let n=2;n<=5;n++){g.floor.lever=true;g.travel(n);}
  const matron=g.mobs.find(m=>m.key==='drowMatron');
  matron.hp=1;
  g.callGallery(matron);
  frame();
  return {g,frame,matron};
}

for(const tail of [.0002,.000001,.00000001]){
  test('Matron lightning leaves a moving patrol in stride with '+tail+' s left',async()=>{
    const {g,frame,matron}=await gallery();
    g.galleryStrike.remaining=.02-tail;
    frame(20);
    assert.equal(g.galleryStrike,null);
    const patrol=g.mobs.find(m=>m.key==='drowMage'&&m.travelled>0);
    assert(patrol);
    assert(Math.abs(patrol.travelled-.44*.02)<1e-9);
    assert(patrol.walking);
    assert(Math.abs(Math.hypot(patrol.moveForward,patrol.moveSide)-1)<1e-9);
    assert(!matron.walking);
  });
}

test('A patrol turning in place keeps its feet planted after lightning',async()=>{
  const {g,frame}=await gallery();
  const mage=g.mobs.find(m=>m.key==='drowMage');
  Object.assign(mage,{yaw:0,phase:0,travelled:0,y:mage.sy-1});
  g.galleryStrike.remaining=.019999;
  frame(20);
  assert(mage.pivoting);
  assert(!mage.walking);
  assert.equal(mage.travelled,0);
});
