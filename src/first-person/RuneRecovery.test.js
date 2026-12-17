'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const boot=require('./PlayHarness');

for(const timer of ['swing','evade','stun'])test('Rune picker explains '+timer+' and preserves the selection dialog',async()=>{
  const {game:g,listeners,elements,frame}=await boot();
  g.s.party[3].up=true;
  const press=key=>listeners.keydown({key,preventDefault(){}});
  frame();
  if(timer==='swing'){
    press('1');
    listeners.keyup({key:'1'});
  }else if(timer==='evade')press(' ');
  else g.timers.stun=.4;
  assert(g.timers[timer]>0);
  press('r');
  const modal=elements.modal;
  assert.match(modal.innerHTML,/Resume play/);
  assert.match(modal.innerHTML,/data-cmd="power" data-arg="3"[^>]*disabled/);
  press('4');
  assert(modal.open);
  assert.equal(g.s.focus,3);
  press('r');
  for(let i=0;i<17;i++)frame(50);
  press('r');press('4');
  assert(!modal.open);
  assert.equal(g.s.focus,2);
  assert(g.timers.shield>0);
});

test('Combat portraits explain why a rune is unavailable during recovery',async()=>{
  const {game:g,listeners,elements}=await boot({coarse:true});
  g.s.combat={round:1};
  g.timers.swing=.3;
  listeners.click({target:{closest:()=>({dataset:{cmd:'hero',arg:'0'}})},detail:1});
  assert.match(elements.modal.innerHTML,/Resume play/);
  assert.match(elements.modal.innerHTML,/data-cmd="power"[^>]*disabled/);
});
