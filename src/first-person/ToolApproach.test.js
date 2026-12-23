'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const [coarse,repeat] of [[false,'use'],[true,'use'],[true,'approach']])
test('Search tools beside a distant patrol, touch='+coarse+', repeat='+repeat,async()=>{
  const {game:g,elements:{prompt,modal},frame,listeners,document}=await boot({coarse});
  g.rng=()=>.5;
  g.floor.lever=true;g.travel(2);
  g.s.ix=7;
  Object.assign(g.p,{x:50.64095,y:62.02709,yaw:1.36,pitch:-.412694});
  function onlyApproach(){
    assert(!g.s.combat&&g.canReachProp(g.area.tools));
    assert.equal(g.approach()?.ix,8);
    assert.equal(g.nearby(),null);
    assert.match(prompt.innerHTML,/data-cmd="approach"/);
    assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  }
  frame(16);
  assert(g.hostile(g.room));
  onlyApproach();
  g.passUnseen(7);
  g.p.yaw=1.52; // Within normal search assist, outside deliberate aim.
  frame(100);
  assert(!g.hostile(g.room));
  onlyApproach();
  g.p.yaw=1.36;
  frame(100);
  assert(g.world.free(g.p.x,g.p.y,.29)&&g.canReachProp(g.area.tools));
  assert.equal(g.approach()?.ix,8);
  assert.match(prompt.innerHTML,/data-cmd="use"[^>]*aria-label="Search tools"/);
  assert.match(prompt.innerHTML,/data-cmd="approach".*>Approach</);
  function press(cmd,key,id,clientX){
    if(!coarse){
      listeners.keydown({key,preventDefault(){}});
      listeners.keyup({key});
      return;
    }
    const button={dataset:{cmd}},target={closest:()=>button};
    document.elementFromPoint=()=>target;
    for(const type of ['pointerdown','pointerup','click'])listeners[type]({
      type,target,pointerId:id,pointerType:'touch',isPrimary:true,button:0,
      clientX,clientY:250,timeStamp:id*100,detail:type==='click'?1:0
    });
  }
  press('use','e',2,110);
  frame(100);
  assert.deepEqual([...g.floor.searched],[7]);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  assert.match(prompt.innerHTML,/data-cmd="approach"/);
  assert.equal(g.approach()?.ix,8);
  const reward=JSON.stringify(g.s.bag);
  // The wider, recentered Approach can now cover the former Search position.
  press(repeat,'e',3,110);
  assert.equal(JSON.stringify(g.s.bag),reward);
  assert(!modal.open);
  press('approach','b',4,160);
  assert(modal.open&&!g.s.combat);
  assert.match(modal.innerHTML,/data-cmd="check" data-arg="8"/);
  assert.deepEqual([...g.floor.searched],[7]);
});
