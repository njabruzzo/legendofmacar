'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

for(const coarse of [false,true])for(const [art,name,power] of [
  ['pordoom','Pordum','Split stone'],['fendur','Fendur','Deadeye'],
  ['orbo','Orbo','Shield wall'],['talpor','Talpor','Stone prayer']
]){
  test((coarse?'Touch':'Keyboard')+' first awakening teaches '+name+'’s power',async()=>{
    const {game:g,listeners,elements,frame}=await boot({coarse});
    const click=cmd=>listeners.click({target:{closest:()=>({dataset:{cmd}})},detail:1});
    const body=g.items.find(o=>o.act===art);
    Object.assign(g.p,{x:body.x,y:body.y+1.2,yaw:0});
    frame();
    const interact=()=>listeners.keydown({key:'e',preventDefault(){}});
    if(coarse)click('use');else interact();
    for(let i=0;i<34&&!elements.modal.open;i++)frame();
    assert(elements.modal.open);
    if(coarse)click('close');else interact();
    const hint=elements.hint.innerHTML;
    assert(hint.includes(power+' unlocked'));
    assert(hint.includes(name+'’s directions'));
    assert(hint.includes('compass diamond'));
    assert(hint.includes(coarse?'Menu → Gather company':'X · Gather kin'));
    click('dismissGuide');
    assert(!elements.hint.innerHTML.includes('unlocked'));
  });
}

test('Holding E past the first reply keeps directions until a fresh press',async()=>{
  const {game:g,listeners,elements,frame}=await boot();
  const press=(repeat=false)=>listeners.keydown({key:'e',code:'KeyE',repeat,preventDefault(){}});
  frame();
  press();
  for(let i=0;i<34&&!elements.modal.open;i++)frame();
  assert(elements.modal.open);
  press();
  assert.match(elements.hint.innerHTML,/Split stone unlocked/);
  const target=g.items.find(o=>o.act==='fendur');
  g.p.yaw=Math.atan2(target.x-g.p.x,g.p.y-target.y);
  assert.equal(g.nearby(),null);
  press(true);
  frame(80);
  assert.match(elements.hint.innerHTML,/Split stone unlocked/);
  listeners.keyup({key:'e',code:'KeyE'});
  press();
  assert.doesNotMatch(elements.hint.innerHTML,/unlocked/);
  assert.equal(g.allies,1);
});
