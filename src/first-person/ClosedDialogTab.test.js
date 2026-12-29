'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const boot=require('./PlayHarness');

test('Tab opens the pack while focus still belongs to a dismissed dialog',async()=>{
  const {listeners,elements:{modal},document}=await boot();
  const button=cmd=>({dataset:{cmd},matches(selector){
    return selector==='button[data-cmd]:focus-visible'&&document.activeElement===this;
  }});
  const dismiss=button('close'),map=button('map');
  modal.contains=node=>node===dismiss;
  function key(key,focus,shiftKey=false){
    document.activeElement=focus;
    let prevented=false;
    listeners.keydown({key,target:focus,shiftKey,preventDefault(){prevented=true;}});
    return prevented;
  }

  assert.equal(key('Tab',map),false,'A focused HUD control keeps native Tab navigation');
  assert(!modal.open);
  key('i',map);
  assert(modal.open);
  assert.equal(key('Tab',dismiss),false);
  assert.equal(key('Tab',dismiss,true),false);
  assert(modal.open);

  // Chromium can send Tab to Close after Escape cancels the dialog
  // and before the queued close event has fired.
  key('Escape',dismiss);
  modal.events.cancel({preventDefault(){}});
  assert(!modal.open);
  assert.equal(key('Tab',dismiss,true),false,'Shift+Tab can still enter HUD navigation');
  assert.equal(key('Tab',dismiss),true,'Plain Tab reopens the pack');
  assert(modal.open);
  assert.match(modal.innerHTML,/Macar’s pack/);
});
