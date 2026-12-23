'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

function emberHall(g){
  g.rng=()=>.5;
  for(let n=2;n<=6;n++){g.floor.lever=true;g.travel(n);}
  g.s.ix=3;
  g.s.focus=1;
  Object.assign(g.p,{x:17.728373296112423,y:2.506730103946114,yaw:1.728,pitch:-.19});
  assert(g.world.free(g.p.x,g.p.y,.29)&&g.brazierInReach());
  assert(g.hostile(g.room));
  assert.equal(g.approach()?.ix,7);
  assert.equal(g.nearby(),null);
  g.passUnseen(3);
}

for(const coarse of [false,true])
test('Ember Hall · draw once beside Follow the slag, touch='+coarse,async()=>{
  const {game:g,frame,elements:{prompt,modal},document,listeners}=await boot({coarse});
  emberHall(g);
  for(const [pitch,focus] of [[-.35,1],[.3,1],[-.19,3]]){
    g.p.pitch=pitch;g.s.focus=focus;
    assert.equal(g.approach()?.ix,7);
    assert.equal(g.nearby(),null);
    g.command('use');
    assert.equal(g.s.focus,focus);
    assert(!g.floor.spentBraziers?.[3]);
  }
  g.s.focus=1;
  frame(16);
  assert(!g.hostile(g.room));
  assert.equal(g.approach()?.ix,7);
  assert.match(prompt.innerHTML,/class="interact draw-rune" data-cmd="use"[^>]*aria-label="Draw one rune"/);
  assert.match(prompt.innerHTML,/data-cmd="approach".*>Approach</);
  function press(cmd,id){
    if(!coarse){
      listeners.keydown({key:'e',timeStamp:id*100,preventDefault(){}});
      listeners.keyup({key:'e'});
      return;
    }
    const target={dataset:{cmd},closest(){return this;}};
    document.elementFromPoint=()=>target;
    for(const type of ['pointerdown','pointerup','click'])listeners[type]({
      type,target,pointerId:id,pointerType:'touch',isPrimary:true,button:0,
      clientX:110,clientY:250,timeStamp:id*100,detail:type==='click'?1:0
    });
  }
  press('use',2);
  frame(100);
  assert.equal(g.s.focus,2);
  assert(g.floor.spentBraziers[3]);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  assert.match(prompt.innerHTML,/data-cmd="approach"/);
  // The recentered patrol button can cover the former draw button.
  press(coarse?'approach':'use',3);
  assert(!modal.open&&!g.s.combat);
  listeners.keydown({key:'b',timeStamp:400,preventDefault(){}});
  assert(modal.open&&!g.s.combat);
  assert.match(modal.innerHTML,/data-cmd="check" data-arg="7"/);
  assert.equal(g.s.focus,2);
});

for(const won of [false,true])
test('A delayed Approach click preserves '+(won?'victory':'poison death'),async()=>{
  let writes=0;
  const {game:g,frame,elements:{prompt,modal},listeners}=await boot({
    localStorage:{getItem(){return null;},setItem(){writes++;}}
  });
  emberHall(g);
  frame(16);
  assert.match(prompt.innerHTML,/data-cmd="approach"/);
  const target={dataset:{cmd:'approach'},closest(){return this;}};
  const fire=type=>listeners[type]({type,target,pointerId:3,pointerType:'mouse',
    isPrimary:true,button:0,clientX:110,clientY:250,timeStamp:type==='pointerdown'?100:220,
    detail:type==='click'?1:0,preventDefault(){}});
  fire('pointerdown');
  if(won){g.s.won=true;g.message='Victory';}
  else{g.s.party[0].hp=1;g.timers.poison=.01;}
  frame(16);
  const terminal=modal.innerHTML,state=JSON.stringify(g.s),saved=writes;
  assert.match(terminal,won?/The curse is broken/:/The Stone calls you home/);
  fire('pointerup');
  fire('click');
  assert(modal.open&&modal.innerHTML===terminal,'the terminal dialog must stay open');
  assert.equal(g.approach(),null);
  assert.equal(JSON.stringify(g.s),state);
  assert.equal(writes,saved);
});
