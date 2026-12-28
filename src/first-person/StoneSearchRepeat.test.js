'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

async function openPillar(){
  const {game:g,frame,document,listeners,elements:{modal}}=await boot({coarse:true});
  for(let n=2;n<=8;n++){g.floor.lever=true;g.travel(n);}
  const room=g.rooms.find(r=>r.name==='The Broken Watch');
  g.s.ix=room.ix;
  g.floor.visited.push(room.ix);
  for(const m of g.mobs)if(m.ix===room.ix)m.hp=0;
  g.cleanup();
  g.refresh();
  Object.assign(g.p,{x:14.01,y:13.34,yaw:-Math.PI/2,pitch:-.42});
  frame(100);
  assert.equal(g.nearby()?.name,'Column_Broken');

  const button=(cmd,arg)=>({dataset:{cmd,arg},closest(){return this;}});
  function tap(cmd,id,at,offset=0,clickCount=1){
    const target=button(cmd,cmd==='stoneSearch'?String(room.ix):'0');
    document.elementFromPoint=()=>target;
    for(const type of ['pointerdown','pointerup','click']){
      listeners[type]({type,target,pointerType:'touch',pointerId:id,isPrimary:true,isTrusted:true,
        button:0,clientX:114+offset,clientY:496,detail:type==='click'?clickCount:0,
        timeStamp:at+(type==='pointerdown'?0:8)});
    }
  }
  tap('use',1,600);
  assert(modal.open);
  assert.match(modal.innerHTML,/Search this room/);
  return {g,room,modal,tap,frame,keyboard:cmd=>listeners.click({target:button(cmd,'0'),detail:0})};
}

for(const cmd of ['stoneSearch','close']){
  test('Double tap on Use cannot trigger '+cmd+' in the new pillar dialog',async()=>{
    const {g,room,modal,tap}=await openPillar();
    tap(cmd,2,720);
    assert(modal.open);
    assert.deepEqual([...g.floor.searched],[]);
    tap(cmd,3,760);
    assert(!modal.open);
    assert.deepEqual([...g.floor.searched],cmd==='stoneSearch'?[room.ix]:[]);
  });
}

async function searchAtPillar(){
  const run=await openPillar();
  run.tap('stoneSearch',2,1000);
  assert(!run.modal.open);
  assert.deepEqual([...run.g.floor.searched],[run.room.ix]);
  return run;
}

for(const cmd of ['hero','use']){
  const panel=cmd==='hero'?'hero':'stone';
  for(const [delay,offset] of [[120,0],[250,12],[251,0],[120,13]]){
    test('Pillar search then '+cmd+' at '+delay+' ms and '+offset+' px',async()=>{
      const {modal,tap,frame}=await searchAtPillar();
      frame(delay);
      tap(cmd,3,1008+delay,offset);
      if(delay<=250&&offset<=12){
        assert(!modal.open,'A repeat tap activated the control under the dialog');
        frame(40);
        tap(cmd,4,1048+delay,offset);
      }
      assert(modal.open,'A fresh tap must work immediately');
      assert.equal(modal.className,panel);
    });
  }
  test('Keyboard activation of '+cmd+' after pillar search stays available',async()=>{
    const {modal,keyboard}=await searchAtPillar();
    keyboard(cmd);
    assert(modal.open);
    assert.equal(modal.className,panel);
  });
}

for(const cmd of ['close','stoneSearch']){
  test('A counted touch double tap on '+cmd+' uses the stone’s 250 ms window',async()=>{
    for(const delay of [250,300,251]){
      const {g,room,modal,tap}=await openPillar();
      // Chromium may still report click count 2 after the next deliberate tap.
      tap(cmd,2,600+delay,0,2);
      assert.equal(modal.open,delay<=250,'Second tap after '+delay+' ms');
      assert.deepEqual([...g.floor.searched],cmd==='stoneSearch'&&delay>250?[room.ix]:[]);
    }
  });
}
