'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');
const id='legendofmacar.underworld.book1.v2';

async function dismiss(h){
  const {modal}=h.elements;
  assert(modal.open);
  // A noncancelable platform back request closes the dialog after cancel
  // listeners run. The browser delivers the close event in a later task.
  modal.events.cancel({cancelable:false,preventDefault(){}});
  if(modal.open)modal.close();
  await new Promise(resolve=>setImmediate(resolve));
  modal.events.close?.({target:modal});
  h.frame(80);
}

for(const end of ['won','dead']){
  test('Platform dismissal restores the '+end+' panel without restarting',async()=>{
    const {game}=await boot();
    const save=JSON.stringify({...game.s,[end]:true,days:8});
    const h=await boot({localStorage:{getItem:key=>key===id?save:null,setItem(){}}});
    const {modal}=h.elements;
    assert.equal(modal.className,end);
    await dismiss(h);
    assert(modal.open,'The ending must remain visible after native dismissal');
    assert.equal(modal.className,end);
    assert.match(modal.innerHTML,/data-cmd="reset"/);
    assert.equal(h.game.s.days,8);
    assert(h.game.s[end]);
  });
}

test('An ordinary pack dismissal stays closed and resumes play',async()=>{
  const h=await boot();
  h.listeners.keydown({key:'i',preventDefault(){}});
  const time=h.game.time;
  await dismiss(h);
  h.frame(80);
  assert(!h.elements.modal.open);
  assert(h.game.time>time);
});
