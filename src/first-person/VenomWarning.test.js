'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

async function queenAt(range,warmup=6){
  const kit=await boot(),g=kit.game;
  for(const n of [2,3]){g.floor.lever=true;g.travel(n);}
  const queen=g.mobs.find(m=>m.key==='spiderQueen');
  g.mobs=[queen];
  g.s.ix=queen.ix;
  Object.assign(g.p,{x:queen.x,y:queen.y+range,yaw:0,pitch:0});
  g.alert(queen.ix);
  Object.assign(queen,{mode:'chase',cd:0,wind:0,yaw:Math.PI});
  for(let i=0;i<warmup;i++)kit.frame(20);
  return {...kit,queen};
}

for(const guard of [false,true]){
  test('Queen pounce warns of venom before '+(guard?'a block':'an exposed bite'),async()=>{
    const {game:g,queen,elements}=await queenAt(2.2);
    const threat=g.incoming();
    assert.equal(threat.attack,'Pounce');
    assert.equal(threat.venom,true);
    assert.match(elements.focus.innerHTML,/Venom pounce · Block/);
    // Force a hit and a failed poison save. A held guard must prevent venom.
    let first=true;
    g.roll=n=>{if(n===20&&first){first=false;return 20;}return 1;};
    g.dice=()=>6;
    for(let i=0;i<30&&queen.wind>0;i++)g.tick(.02,{block:guard});
    assert.equal(queen.outcome,guard?'block':'hit');
    assert.equal(g.timers.poison,guard?0:4);
  });
}

test('Queen spell keeps its venom warning from windup through flight',async()=>{
  const {game:g,queen,elements,frame}=await queenAt(4.2);
  assert.ok(queen.casting);
  assert.equal(g.incoming().venom,true);
  assert.match(elements.focus.innerHTML,/Venom spell/);
  for(let i=0;i<50&&!g.shots.length;i++)frame(20);
  assert.equal(g.shots.length,1);
  assert.equal(g.incoming().venom,true);
  // The caster can be off-screen. Use the bolt owner, not its trajectory.
  queen.x+=3;
  assert.equal(g.incoming().venom,true);
  g.shots[0]={...g.shots[0],owner:{key:'shaman'}};
  assert.equal(g.incoming().venom,false);
  frame(65);
  assert.match(elements.focus.innerHTML,/Spell · /);
  assert.doesNotMatch(elements.focus.innerHTML,/Venom/);
});

test('Only the next unprotected attacker determines the warning, independent of lock',async()=>{
  const {game:g,queen,elements,frame}=await queenAt(1.6);
  const escort={...queen,key:'wolf',boss:false,name:'Wolf',wind:.19};
  g.mobs.push(escort);
  g.locked=queen;
  assert.equal(g.incoming().venom,false);
  frame(65);
  assert.match(elements.focus.innerHTML,/Pounce · Block/);
  assert.doesNotMatch(elements.focus.innerHTML,/Venom/);
  g.timers.shield=.2;
  assert.equal(g.incoming().venom,true);
  g.timers.shield=1;
  assert.equal(g.incoming(),null);
  g.timers.shield=0;
  g.mobs=[escort];
  Object.assign(escort,{key:'drow',attack:'Sweep',wind:.4,duration:.58});
  frame(65);
  assert.match(elements.focus.innerHTML,/Venom sweep/);
  escort.key='centipede';
  assert.equal(g.incoming().venom,true);
});

for(const hz of [30,60,120]){
  test('Queen cue starts and clears on the first eligible frame at '+hz+' Hz',async()=>{
    const {game:g,queen,elements,frame}=await queenAt(2.2,0);
    let started=false,cleared=false;
    for(let i=0;i<hz;i++){
      frame(1000/hz);
      const shown=elements.focus.innerHTML.includes('Venom pounce');
      assert.equal(shown,!!g.incoming(),'Cue and committed threat disagree at frame '+i);
      if(queen.wind>0)started=true;
      else if(started){cleared=true;break;}
    }
    assert.ok(started&&cleared,'Observed the full windup and impact');
  });
}
