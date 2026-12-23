'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])test('Approach the collapsed entrance before knocking, touch='+coarse,async()=>{
  const {game:g,frame,elements:{hint,prompt},listeners}=await boot({coarse});
  const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd,arg:''}})},detail:1});
  const use=()=>coarse?click('use'):listeners.keydown({key:'e',preventDefault(){}});
  const cue=/Move closer to knock on the beam/;
  frame();
  if(coarse)click('camera');
  assert.equal(g.behindMacar,coarse);
  g.face(Math.PI);
  frame(100);
  assert.match(hint.innerHTML,cue);
  assert.equal(g.nearby(),null);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  use();
  assert(!g.fx.knock);
  assert.equal(g.allies,0);

  g.face(Math.PI/2);
  frame(100);
  assert.doesNotMatch(hint.innerHTML,cue);
  Object.assign(g.p,{yaw:Math.PI,y:g.area.y+g.area.size-1.5});
  frame(100);
  assert.doesNotMatch(hint.innerHTML,cue);
  assert.match(prompt.innerHTML,/data-cmd="use".*Knock on the beam/);
  use();
  assert.match(g.message,/Two quick knocks/);

  for(let n=2;n<=10;n++){
    g.floor.lever=true;
    g.travel(n);
    assert.equal(g.s.n,n);
    Object.assign(g.p,{x:g.area.x,y:g.area.y+g.area.size-3.4,yaw:Math.PI,pitch:0});
    frame(100);
    assert.doesNotMatch(hint.innerHTML,cue);
  }
});
