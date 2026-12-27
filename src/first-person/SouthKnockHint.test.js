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
  assert.equal(hint.className,'beam-approach');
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
  assert.match(prompt.innerHTML,/beam-knock.*data-cmd="use".*Knock on the beam/);
  use();
  assert.match(g.message,/Two quick knocks/);
  frame(100);
  assert.equal(hint.className,'');

  for(let n=2;n<=10;n++){
    g.floor.lever=true;
    g.travel(n);
    assert.equal(g.s.n,n);
    Object.assign(g.p,{x:g.area.x,y:g.area.y+g.area.size-3.4,yaw:Math.PI,pitch:0});
    frame(100);
    assert.doesNotMatch(hint.innerHTML,cue);
  }
});

for(const [i,art] of ['pordoom','fendur','orbo','talpor'].entries())
for(const coarse of [false,true])for(const rear of [false,true])for(const pin of [false,true])
test('Beam during '+art+' directions, touch='+coarse+', rear='+rear+', pin='+pin,async()=>{
  const {game:g,listeners:l,frame,elements:{hint,prompt,modal,notice}}=await boot({coarse,audio:{innerWidth:460,innerHeight:250}});
  const act=cmd=>coarse?l.click({target:{closest:()=>({dataset:{cmd}})},detail:1}):
    l.keydown({key:'e',preventDefault(){}});
  if(rear)l.keydown({key:'o',preventDefault(){}});
  assert.equal(g.behindMacar,rear);
  const {x,y}=g.p,body=g.items.find(o=>o.act===art);
  if(pin)g.command('pin',6);
  Object.assign(g.p,{x:body.x,y:body.y+1.2,yaw:0});
  frame();act('use');
  for(let n=0;n<34&&!modal.open;n++)frame();
  assert(modal.open);
  act('close');
  const cue=/Move closer to knock on the beam/,next=i?'Pordum':'Fendur';
  Object.assign(g.p,{x,y,yaw:Math.PI});
  frame(100);
  assert.match(hint.innerHTML,/unlocked/);
  assert.match(hint.innerHTML,cue);
  assert.doesNotMatch(prompt.innerHTML,/data-cmd="use"/);
  g.p.y=g.area.y+g.area.size-1.5;
  frame(100);
  assert.doesNotMatch(hint.innerHTML,/directions/);
  assert.match(prompt.innerHTML,/beam-knock.*data-cmd="use".*Knock on the beam/);
  act('use');
  assert.equal(g.fx.knock,true);
  assert(g.message.includes('Turn back and awaken '+next+'.'));
  assert.equal(g.allies,1);
  assert.equal(g.s.scout,i+1);
  assert.equal(g.floor.pin,pin?6:undefined);
  Object.assign(g.p,{y,yaw:Math.PI/2});
  frame(100);
  assert.equal(notice.className,'knock');
  assert.match(notice.innerHTML,/Only stone answers/);
  assert.doesNotMatch(hint.innerHTML,cue);
  assert.match(hint.innerHTML,pin?/Compass follows your map pin/:new RegExp('Follow the compass diamond to '+next));
});
