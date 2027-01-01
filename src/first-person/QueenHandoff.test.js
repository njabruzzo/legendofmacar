'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const hz of [30,60,120]){
  test('Queen Hall warning switches to the escort on the first blocked bite at '+hz+' Hz',async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse:true,audio:{innerWidth:844,innerHeight:390}});
    for(const n of [2,3]){g.floor.lever=true;g.travel(n);}
    const queen=g.mobs.find(m=>m.key==='spiderQueen');
    const escort=g.mobs.find(m=>m.ix===queen.ix&&m.key==='spider');
    g.s.ix=queen.ix;
    Object.assign(g.p,{x:queen.x,y:queen.y+2.45,yaw:0,pitch:0});
    for(const member of g.s.party)member.up=true;
    g.refresh();
    g.rally();
    g.alert(queen.ix);
    // Both pounces share the same sector, attack name and defense advice.
    for(const [m,a,d] of [[queen,-.3,2.45],[escort,.3,1.44]]){
      Object.assign(m,{x:g.p.x+d*Math.sin(a),y:g.p.y-d*Math.cos(a),mode:'chase',cd:0,wind:0,yaw:Math.PI+a});
      assert(g.world.free(m.x,m.y));
    }
    listeners.keydown({key:'2',preventDefault(){}});
    let previous;
    for(let i=0;i<hz;i++){
      frame(1000/hz);
      const next=g.incoming();
      if(queen.outcome==='block'){
        assert(escort.wind>0);
        assert.doesNotMatch(elements.game.className,/\bpouncing\b/);
        assert.equal(next.seconds,escort.wind);
        assert(next.progress<previous.progress);
        assert.match(elements.focus.innerHTML,/Ahead · Venom pounce · Block/);
        const bar=elements.focus.innerHTML.match(/Venom pounce · Block<i style="width:(\d+)%"/);
        assert.equal(Number(bar[1]),Math.round(next.progress*100));
        return;
      }
      previous=next;
    }
    assert.fail('The Queen never reached the guard');
  });
}

test('Queen Hall keeps poison clear of the bite through recovery on touch',async()=>{
  const {game:g,frame,elements}=await boot({coarse:true,audio:{innerWidth:480,innerHeight:270}});
  for(const n of [2,3]){g.floor.lever=true;g.travel(n);}
  const queen=g.mobs.find(m=>m.key==='spiderQueen');
  g.mobs=[queen];
  g.s.ix=queen.ix;
  Object.assign(g.p,{x:queen.x,y:queen.y+2.2,yaw:0,pitch:0});
  g.alert(queen.ix);
  Object.assign(queen,{mode:'chase',cd:0,wind:0,yaw:Math.PI});
  // Force the hit and fail the poison save.
  let first=true,wind=false,hit=false;
  g.roll=n=>{if(n===20&&first){first=false;return 20;}return 1;};
  g.dice=()=>6;
  for(let i=0;i<90;i++){
    frame(1000/60);
    const active=/\bpouncing\b/.test(elements.game.className);
    if(queen.wind){
      assert.equal(queen.attack,'Pounce');
      assert(active);
      wind=true;
    }else if(queen.recovery){
      assert(wind&&active);
      assert.equal(queen.outcome,'hit');
      assert.match(elements.hint.innerHTML,/Poisoned · 4 HP at risk/);
      hit=true;
    }else if(hit){
      assert(!active);
      assert.match(elements.hint.innerHTML,/Poisoned · 4 HP at risk/);
      return;
    }
  }
  assert.fail('Expected windup, poison and completed recovery');
});

async function queenDuel(stamina=100){
  const {game:g,frame,elements,listeners}=await boot({coarse:true,audio:{innerWidth:480,innerHeight:270}});
  for(const n of [2,3]){g.floor.lever=true;g.travel(n);}
  const queen=g.mobs.find(m=>m.key==='spiderQueen');
  const escort=g.mobs.find(m=>m.ix===queen.ix&&m.key==='spider');
  g.mobs=[queen];
  g.s.ix=queen.ix;
  Object.assign(g.p,{x:queen.x,y:queen.y+2.2,yaw:0,pitch:0,stamina});
  g.alert(queen.ix);
  Object.assign(queen,{mode:'chase',cd:0,wind:0,yaw:Math.PI});
  return {g,frame,elements,listeners,queen,escort};
}

for(const hz of [30,60,120])for(const next of ['Pounce','Cast']){
  test('Guarding between Queen attacks yields to '+next+' at '+hz+' Hz',async()=>{
    const {g,frame,elements,listeners,queen,escort}=await queenDuel();
    const tick=()=>frame(1000/hz),key=(k,up=false)=>listeners[up?'keyup':'keydown']({key:k,preventDefault(){}});
    const classes=()=>elements.game.className;
    key('2');
    g.roll=()=>1;
    g.dice=()=>6;
    let blocked=false;
    for(let i=0;i<hz*2;i++){
      tick();
      if(queen.recovery)blocked=true;
      if(!blocked)continue;
      assert.equal(queen.outcome,'block');
      assert.match(classes(),/\b(pouncing|queen-status)\b/);
      if(!queen.recovery&&classes().includes('queen-status'))break;
    }
    assert(blocked&&!queen.recovery);
    assert.match(classes(),/queen-status/);
    assert.match(elements.hint.innerHTML,/Guarding/);
    if(next==='Pounce'){
      // A second attacker owns the warning even while tracking the Queen.
      g.locked=queen;
      Object.assign(escort,{x:g.p.x+.45,y:g.p.y-1.25,mode:'chase',attack:'Pounce',
        aim:Math.PI+.35,yaw:Math.PI+.35,wind:.45,duration:.52,casting:false});
      g.mobs.push(escort);
      tick();
      assert.equal(g.incoming().source,escort);
      assert.doesNotMatch(classes(),/queen-status|pouncing/);
      escort.wind=0;
      escort.cd=2;
      g.locked=escort;
      tick();
      assert.equal(g.encounterTarget(),escort);
      assert.doesNotMatch(classes(),/queen-status|pouncing/);
      g.mobs.pop();
      g.locked=null;
      key('z');tick();
      assert.equal(g.locked,queen);
      assert.match(classes(),/queen-status/);
      key('o');tick();
      assert.match(classes(),/behind/);
      assert.doesNotMatch(classes(),/queen-status/);
      key('o',true);key('o');tick();
      assert.match(classes(),/queen-status/);
      key('2',true);tick();
      assert.match(classes(),/queen-status/);
      assert.doesNotMatch(elements.reticle.className,/guard/);
      assert.doesNotMatch(elements.hint.innerHTML,/Guarding/);
      key('2');tick();
      assert.match(classes(),/queen-status/);
    }
    Object.assign(g.p,{x:queen.x,y:queen.y+(next==='Cast'?3.019:2.2)});
    Object.assign(queen,{cd:0,yaw:Math.PI});
    tick();
    assert(queen.wind>0);
    assert.equal(queen.attack,next);
    assert.doesNotMatch(classes(),/queen-status/);
    assert.equal(classes().includes('pouncing'),next==='Pounce');
  });
}

for(const hz of [30,60,120])test('Queen guard break yields to an escort and clears on poison expiry at '+hz+' Hz',async()=>{
  const {g,frame,elements,listeners,queen,escort}=await queenDuel(9);
  const tick=()=>frame(1000/hz),hint=()=>elements.hint.innerHTML,classes=()=>elements.game.className;
  listeners.keydown({key:'2',preventDefault(){}});
  let hit=false;
  g.roll=n=>{if(n===20&&!hit){hit=true;return 20;}return 1;};
  g.dice=()=>6;
  for(let i=0;i<hz*2&&!g.timers.stun;i++)tick();
  assert(g.timers.stun&&g.timers.poison);
  listeners.keyup({key:'2',preventDefault(){}});
  queen.cd=6;
  for(let i=0;i<hz&&queen.recovery;i++)tick();
  assert(!queen.recovery&&g.timers.stun&&!g.guarding);
  assert.match(classes(),/queen-status/);
  assert.match(hint(),/Guard broken · Step clear · Poisoned/);
  Object.assign(escort,{x:g.p.x+.45,y:g.p.y-1.25,mode:'chase',attack:'Pounce',
    aim:Math.PI+.35,yaw:Math.PI+.35,wind:.45,duration:.52,casting:false});
  g.mobs.push(escort);
  tick();
  assert.equal(g.incoming().source,escort);
  assert.doesNotMatch(classes(),/queen-status|pouncing/);
  assert.match(elements.focus.innerHTML,/Venom pounce/);
  assert.match(hint(),/Guard broken .*Poisoned/);
  g.mobs.pop();
  for(let i=0;i<hz&&g.timers.stun;i++)tick();
  assert.match(classes(),/queen-status/);
  assert.match(hint(),/^Poisoned · 4 HP at risk/);
  for(let i=0;i<hz*4&&g.timers.poison;i++)tick();
  assert.equal(g.timers.poison,0);
  assert.match(classes(),/queen-status/);
  assert.doesNotMatch(hint(),/Poisoned|Guard broken/);
});
