'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true]){
  test('Counter cue follows the reachable orc while tracking a distant orc, touch='+coarse,async()=>{
    const {game:g,elements,frame}=await boot({coarse});
    g.mobs=[];
    g.spawn(0,['orc','orc'],false);
    const [near,far]=g.mobs;
    Object.assign(near,{x:g.p.x+.65,y:g.p.y-1.4,stagger:1});
    Object.assign(far,{x:g.p.x,y:g.p.y-3.2});
    g.alert(0);
    g.locked=far;
    g.s.focus=1;
    frame();
    assert.equal(g.locked,far);
    assert.equal(elements.hint.innerHTML,coarse?'Tap Strike':'1  Strike');
    assert.equal(g.aim(16,.28),far);
    assert(g.canRiposte(near));
    assert.match(elements.focus.innerHTML,/↗ Nearby · Riposte/);
    assert.equal(elements.reticle.className,'hostile');
    g.command('attack');
    assert.equal(g.pendingStrike.target,near);
    frame(70);
    assert.doesNotMatch(elements.focus.innerHTML,/Riposte/);
  });
}

test('A nearby opening yields to danger and requires enough stamina',async()=>{
  const {game:g,elements,frame}=await boot();
  g.mobs=[];
  g.spawn(0,['orc','orc'],false);
  const [near,far]=g.mobs;
  Object.assign(near,{x:g.p.x-.65,y:g.p.y-1.4,recovery:1});
  Object.assign(far,{x:g.p.x,y:g.p.y-3.2});
  g.alert(0);
  frame(70);
  assert.match(elements.focus.innerHTML,/↖ Nearby · Opening/);
  g.p.stamina=0;
  frame(70);
  assert.doesNotMatch(elements.focus.innerHTML,/Opening/);
  g.p.stamina=90;
  g.incoming=()=>({sector:0,progress:.6,attack:'Strike',seconds:.3});
  frame(70);
  assert.match(elements.focus.innerHTML,/Ahead · Strike/);
  assert.doesNotMatch(elements.focus.innerHTML,/Opening/);
});
