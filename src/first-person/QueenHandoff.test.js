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
