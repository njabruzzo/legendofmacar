'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const locked of [false,true]){
  test('Encounter health follows the first changed frame, touch='+coarse+', locked='+locked,async()=>{
    const {game:g,frame,elements}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['duergar'],false);
    const [foe]=g.mobs;
    Object.assign(foe,{x:g.p.x,y:g.p.y-1.8,mode:'chase',hp:40,max:40});
    g.s.combat={round:1};
    if(locked)g.toggleLock();
    // Isolate the health change from movement, warning and reach updates.
    g.tick=()=>{};
    frame(70);
    const label=()=>elements.focus.innerHTML;
    assert.match(label(),/40 \/ 40 HP/);
    assert.equal(!!g.locked,locked);
    foe.hp=30;
    frame(8);
    assert.match(label(),/30 \/ 40 HP/);
    assert.match(label(),/width:75%/);
    foe.hp=20;
    frame(8);
    assert.match(label(),/20 \/ 40 HP/);
    assert.match(label(),/width:50%/);
    foe.hp=0;
    g.s.combat=null;
    frame(8);
    assert.doesNotMatch(label(),/\/ 40 HP/);
  });
}

test('The duergar bar changes on contact even one millisecond after a HUD refresh',async()=>{
  const {game:g,frame,elements}=await boot();
  g.mobs=[];
  g.spawn(0,['duergar'],false);
  const [foe]=g.mobs;
  Object.assign(foe,{x:g.p.x,y:g.p.y-1.8,cd:100,hp:60,max:60});
  g.s.scout=0;
  g.alert(0);
  g.rng=()=>.91;
  frame(100);
  g.strike();
  frame(60);frame(60);frame(79);
  assert.equal(foe.hp,60);
  assert.match(elements.focus.innerHTML,/60 \/ 60 HP/);
  frame(1);
  assert(foe.hp>0&&foe.hp<60);
  assert(elements.focus.innerHTML.includes(foe.hp+' / 60 HP'));
  const after=foe.hp;
  frame(20);
  assert.equal(foe.hp,after);
});
