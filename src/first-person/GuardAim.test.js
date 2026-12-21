'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const d of [2.5,5,15])for(const state of ['guard','shield','tired']){
  test('Reacquire a pursuer during '+state+' at '+d+' m',async()=>{
    const {game:g,frame,elements,listeners}=await boot({coarse:true,audio:{innerWidth:1000,innerHeight:600}});
    g.tick=()=>{};
    g.mobs=[];
    g.spawn(0,['orc'],false);
    g.s.combat={round:1};
    Object.assign(g.p,{x:32,y:58,yaw:.94,pitch:0});
    Object.assign(g.mobs[0],{mode:'chase',x:32,y:58-d});
    if(state==='guard')g.guarding=true;
    if(state==='shield')g.timers.shield=3;
    if(state==='tired')g.p.stamina=1;
    frame(90);
    assert.equal(g.encounterTarget(),null);
    const hint=elements.hint.innerHTML;
    assert.match(hint,/Guarding|Shield wall|recover stamina/);
    const send=(type,x)=>listeners[type]({type,pointerType:'touch',pointerId:1,button:0,
      buttons:1,clientX:x,clientY:100,target:{closest:()=>null}});
    send('pointerdown',750);
    send('pointermove',590);
    frame(8);
    assert.equal(g.encounterTarget(),g.mobs[0]);
    assert.match(elements.reticle.className,d<3?/inrange/:/hostile/);
    assert.equal(elements.hint.innerHTML,hint);
    send('pointermove',750);
    frame(8);
    assert.doesNotMatch(elements.reticle.className,/inrange|hostile/);
    assert.equal(elements.hint.innerHTML,hint);
  });
}

test('Turning under guard does not reveal a pursuer behind a pillar',async()=>{
  const {game:g,frame,elements,listeners}=await boot({coarse:true,audio:{innerWidth:1000,innerHeight:600}});
  g.tick=()=>{};
  g.mobs=[];
  g.spawn(0,['orc'],false);
  g.s.combat={round:1};
  g.guarding=true;
  const {x,y}=g.area.posts[1];
  Object.assign(g.mobs[0],{mode:'chase',x:x-1.5,y});
  Object.assign(g.p,{x:x+2,y,yaw:-Math.PI/2+.928,pitch:0});
  assert.equal(g.world.clear(g.p,g.mobs[0]),false);
  frame(90);
  for(const [type,clientX] of [['pointerdown',750],['pointermove',590]]){
    listeners[type]({type,pointerType:'touch',pointerId:1,button:0,buttons:1,
      clientX,clientY:100,target:{closest:()=>null}});
  }
  frame(8);
  assert.equal(g.encounterTarget(),null);
  assert.doesNotMatch(elements.reticle.className,/hostile|inrange/);
  assert.equal(elements.hint.innerHTML,'Guarding');
});
